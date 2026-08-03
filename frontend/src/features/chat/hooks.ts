import { useCallback, useEffect, useRef, useState } from 'react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import { createChatRoom, getChatMessages, getChatRooms, searchChatUsers } from './api'
import type {
  ChatMessage,
  ChatMessageListResponse,
  PendingChatMessage,
  RoomTopicMessageFrame,
} from './types'
import { useSubscription } from '@/socket/useSubscription'
import { publishStomp, useStompConnectionStatus } from '@/socket/stompClient'
import { useAuthStore } from '@/stores/useAuthStore'
import type { QueryClient } from '@tanstack/react-query'

/** 에코가 이 시간 안에 안 오면 실패로 본다. 명세에 정확한 값이 없어 임의로 정했다. */
const SEND_ECHO_TIMEOUT_MS = 10_000
const MAX_MESSAGE_LENGTH = 1000

function generateClientMessageId(): string {
  // 형식은 명세에 안 정해져 있다 — 서버 입장에선 "고유하기만 하면" 되는 멱등키.
  return `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * 메시지 목록 캐시 맨 뒤(최신 페이지)에 이어붙인다. 실시간 수신(1건)과 재연결 갭
 * 복구(여러 건) 둘 다 이걸 쓴다. message_id로 이미 있는 건 걸러낸다.
 */
function appendMessagesToCache(
  queryClient: QueryClient,
  roomId: number,
  newMessages: ChatMessage[],
) {
  if (newMessages.length === 0) return
  queryClient.setQueryData<InfiniteData<ChatMessageListResponse>>(
    ['chat', 'rooms', roomId, 'messages'],
    (old) => {
      if (!old || old.pages.length === 0) return old
      const lastIndex = old.pages.length - 1
      const lastPage = old.pages[lastIndex]
      const existingIds = new Set(lastPage.messages.map((m) => m.message_id))
      const toAdd = newMessages.filter((m) => !existingIds.has(m.message_id))
      if (toAdd.length === 0) return old
      const pages = [...old.pages]
      pages[lastIndex] = { ...lastPage, messages: [...lastPage.messages, ...toAdd] }
      return { ...old, pages }
    },
  )
}

/** keyword가 빈 문자열이면 호출 자체를 안 한다 — 모달을 막 열었을 때 빈 검색을 안 쏘려는 것. */
export function useChatUserSearch(keyword: string) {
  return useQuery({
    queryKey: ['chat', 'users', 'search', keyword],
    queryFn: () => searchChatUsers(keyword),
    enabled: keyword.trim().length > 0,
  })
}

export function useCreateChatRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createChatRoom,
    // 새 방이든 재사용한 기존 방이든, 목록 화면으로 돌아갔을 때 staleTime(30초) 안에
    // 캐시된 예전 목록이 그대로 보이지 않게 무효화해서 다음 조회 때 다시 받아오게 한다.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] })
    },
  })
}

/** 대화 목록 — 페이지네이션 없이 진입 시 한 번에 전부 받는다 (types.ts 주석 참고). */
export function useChatRooms() {
  return useQuery({
    queryKey: ['chat', 'rooms'],
    queryFn: getChatRooms,
  })
}

/**
 * 방 메시지. 초기 로드(파라미터 없음)로 최신 20개를 받고, 위로 스크롤하면
 * getPreviousPageParam으로 계산한 before 커서로 과거 방향을 이어서 받는다
 * (TanStack Query의 양방향 무한 쿼리 — fetchPreviousPage로 앞쪽에 붙는다).
 *
 * 이 조회 자체가 "읽음 처리" 부수효과를 가진다는 명세라, 첫 페이지를 성공적으로
 * 받으면 대화 목록 캐시를 무효화해서 목록으로 돌아갔을 때 안읽음 뱃지가 사라지게 한다.
 */
export function useChatMessages(roomId: number) {
  const queryClient = useQueryClient()
  const hasMarkedRead = useRef(false)

  const query = useInfiniteQuery({
    queryKey: ['chat', 'rooms', roomId, 'messages'],
    queryFn: ({ pageParam }) =>
      getChatMessages(roomId, pageParam !== undefined ? { before: pageParam } : undefined),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: () => undefined, // 최신 방향으로는 더 안 감 — 초기 로드가 이미 최신 페이지
    getPreviousPageParam: (firstPage) =>
      firstPage.page_info.has_previous
        ? (firstPage.page_info.oldest_message_id ?? undefined)
        : undefined,
  })

  useEffect(() => {
    if (query.data && !hasMarkedRead.current) {
      hasMarkedRead.current = true
      queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] })
    }
  }, [query.data, queryClient])

  return query
}

/**
 * 방 topic(`/topic/chat/rooms/{room_id}`) 구독 + 메시지 전송을 함께 다룬다. 같이 두는
 * 이유는 "보낸 메시지가 성공했는지"를 이 구독으로 받는 에코(MESSAGE 프레임)로만 알 수
 * 있어서(SEND는 fire-and-forget, 응답이 없음) — 전송과 확인이 원래 한 쌍이다.
 *
 * 채팅방 화면에 들어가 있는 동안만 구독이 살아있고, 나가면(언마운트) 자동 해제된다
 * (socket/useSubscription.ts).
 *
 * - MESSAGE 프레임: useChatMessages의 무한 쿼리 캐시 맨 뒤(최신 페이지)에 직접
 *   이어붙인다. client_message_id가 내가 보낸 pending 메시지와 일치하면 그 pending
 *   항목은 지운다(= 전송 확정). 중복(에코 재수신 등)은 message_id로 걸러낸다.
 * - READ 프레임: 상대가 어디까지 읽었는지 로컬 state로 들고 있다가, 내가 보낸 메시지에
 *   "읽음" 표시를 계산할 때 화면(ChatRoomPage)이 이 값을 쓴다.
 *
 * 읽음 이벤트 발행(SEND /app/chat/rooms/{room_id}/read)도 여기서 한다 — 방을 보고
 * 있는 동안(이 훅이 살아있는 동안) 상대가 보낸 새 메시지가 오면 즉시 발행한다. 내가
 * 보낸 메시지는 발행 대상이 아니다(스스로 읽음 처리할 필요 없음). "나중에 입장"
 * 케이스(메시지 조회 REST의 읽음 부수효과)는 useChatMessages가 이미 처리한다.
 *
 * ⚠️ 실제 연결 테스트는 못 해봤다(백엔드에 WebSocket 자체가 없음) — 명세 기준으로
 * 짜둔 코드다.
 */
export function useChatRoomLive(roomId: number) {
  const queryClient = useQueryClient()
  const myUserId = useAuthStore((state) => state.userId)
  // 읽음 이벤트를 실제로 밀어주는 백엔드 핸들러가 아직 없어(handleFrame 주석 참고)
  // 이 값을 채울 방법이 없다 — 항상 null이라 "읽음" 표시는 지금 절대 안 뜬다.
  // 백엔드가 붙으면 그때 setter를 다시 추가할 것.
  const [partnerLastReadMessageId] = useState<number | null>(null)
  const [pendingMessages, setPendingMessages] = useState<PendingChatMessage[]>([])
  // clientMessageId -> 에코 타임아웃 타이머. 에코 도착·재전송·삭제 시 정리한다.
  const timeoutsRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const clearPendingTimeout = useCallback((clientMessageId: string) => {
    const timer = timeoutsRef.current.get(clientMessageId)
    if (timer) {
      clearTimeout(timer)
      timeoutsRef.current.delete(clientMessageId)
    }
  }, [])

  const destination = Number.isFinite(roomId) ? `/topic/chat/rooms/${roomId}` : null

  const handleFrame = useCallback(
    (payload: unknown) => {
      // 백엔드가 실제로 뿌리는 프레임엔 type 판별 필드가 없다(RoomTopicMessageFrame
      // 주석 참고) — 이 topic에 오는 건 항상 새 메시지 하나. 읽음 이벤트는 백엔드에
      // 아직 핸들러가 없어 여기로 오지 않는다(partnerLastReadMessageId는 그래서 아직
      // 항상 null — "읽음" 표시가 안 뜨는 게 정상이다).
      const frame = payload as RoomTopicMessageFrame

      if (frame.client_message_id) {
        clearPendingTimeout(frame.client_message_id)
        setPendingMessages((prev) =>
          prev.filter((m) => m.client_message_id !== frame.client_message_id),
        )
      }
      appendMessagesToCache(queryClient, roomId, [frame])
      // 대화 목록의 마지막 메시지 미리보기·안읽음 수도 갱신 대상이라 같이 무효화한다.
      queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] })

      // 상대가 보낸 메시지를 지금 방을 보고 있는 중에 실시간으로 받았다 = 바로 읽음.
      // 내가 보낸 메시지(에코)는 스스로 읽음 처리할 필요가 없으니 대상에서 뺀다.
      // ⚠️ 백엔드에 이 destination의 핸들러가 아직 없어(위 주석 참고) 지금은 보내도
      // 아무 효과가 없다 — 핸들러가 붙으면 바로 동작하도록 미리 남겨둔다.
      if (frame.sender_id !== myUserId) {
        publishStomp(`/app/chat/rooms/${roomId}/read`, {
          last_read_message_id: frame.message_id,
        })
      }
    },
    [queryClient, roomId, clearPendingTimeout, myUserId],
  )

  useSubscription(destination, handleFrame)

  // 재연결 갭 복구: 끊겼다가 다시 붙는 동안 놓친 메시지를, 캐시에 있는 가장 최근
  // message_id 기준으로 after 조회해서 채운다(메시지 조회 명세의 ③번 용도).
  // status가 'reconnecting'에서 'connected'로 바뀔 때만 한다 — 'connecting'→'connected'는
  // 최초 접속이라 복구할 갭 자체가 없다(초기 로드가 이미 최신 상태를 준다).
  const socketStatus = useStompConnectionStatus()
  const prevSocketStatusRef = useRef(socketStatus)

  useEffect(() => {
    const prevStatus = prevSocketStatusRef.current
    prevSocketStatusRef.current = socketStatus
    if (prevStatus !== 'reconnecting' || socketStatus !== 'connected') return

    const cached = queryClient.getQueryData<InfiniteData<ChatMessageListResponse>>([
      'chat',
      'rooms',
      roomId,
      'messages',
    ])
    const lastPage = cached?.pages[cached.pages.length - 1]
    const lastMessage = lastPage?.messages[lastPage.messages.length - 1]
    if (!lastMessage) return // 아직 메시지를 한 번도 못 받았으면(초기 로드 전) 복구할 갭이 없다.

    getChatMessages(roomId, { after: lastMessage.message_id })
      .then((result) => {
        appendMessagesToCache(queryClient, roomId, result.messages)
        if (result.messages.length > 0) {
          queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] })
        }
      })
      .catch(() => {
        // 갭 복구 실패해도 앱은 계속 써야 한다 — 메시지 몇 개를 못 받는 정도로 감수한다.
        // 다음 재연결 때 다시 시도되므로 별도 재시도 로직은 안 둔다.
      })
  }, [socketStatus, queryClient, roomId])

  const publish = useCallback(
    (clientMessageId: string, content: string) => {
      const published = publishStomp(`/app/chat/rooms/${roomId}/messages`, {
        client_message_id: clientMessageId,
        content,
      })
      if (!published) {
        // 연결 자체가 안 돼있으면 에코를 기다릴 것도 없이 바로 실패 처리.
        setPendingMessages((prev) =>
          prev.map((m) =>
            m.client_message_id === clientMessageId ? { ...m, status: 'failed' } : m,
          ),
        )
        return
      }
      const timer = setTimeout(() => {
        setPendingMessages((prev) =>
          prev.map((m) =>
            m.client_message_id === clientMessageId ? { ...m, status: 'failed' } : m,
          ),
        )
        timeoutsRef.current.delete(clientMessageId)
      }, SEND_ECHO_TIMEOUT_MS)
      timeoutsRef.current.set(clientMessageId, timer)
    },
    [roomId],
  )

  /** content가 비었거나 1000자를 넘으면 조용히 무시한다 — 버튼 disabled로 이미 막아둘 것. */
  const sendMessage = useCallback(
    (content: string) => {
      const trimmed = content.trim()
      if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return

      const clientMessageId = generateClientMessageId()
      setPendingMessages((prev) => [
        ...prev,
        {
          client_message_id: clientMessageId,
          content: trimmed,
          sent_at: new Date().toISOString(),
          status: 'pending',
        },
      ])
      publish(clientMessageId, trimmed)
    },
    [publish],
  )

  const retryMessage = useCallback(
    (clientMessageId: string) => {
      setPendingMessages((prev) => {
        const target = prev.find((m) => m.client_message_id === clientMessageId)
        if (!target) return prev
        publish(clientMessageId, target.content)
        return prev.map((m) =>
          m.client_message_id === clientMessageId ? { ...m, status: 'pending' } : m,
        )
      })
    },
    [publish],
  )

  const deletePendingMessage = useCallback(
    (clientMessageId: string) => {
      clearPendingTimeout(clientMessageId)
      setPendingMessages((prev) => prev.filter((m) => m.client_message_id !== clientMessageId))
    },
    [clearPendingTimeout],
  )

  // 언마운트(방을 나갈 때) 남은 타이머를 전부 정리한다.
  useEffect(() => {
    const timeouts = timeoutsRef.current
    return () => {
      timeouts.forEach((timer) => clearTimeout(timer))
      timeouts.clear()
    }
  }, [])

  return { partnerLastReadMessageId, pendingMessages, sendMessage, retryMessage, deletePendingMessage }
}
