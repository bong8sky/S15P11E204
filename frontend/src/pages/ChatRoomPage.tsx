import { Fragment, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'
import {
  useChatMessages,
  useChatRooms,
  useChatRoomLive,
  useDeleteChatMessage,
} from '@/features/chat/hooks'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { formatDayLabel, formatTimeLabel, roomDisplayName } from '@/features/chat/format'
import { useStompConnectionStatus } from '@/socket/stompClient'
import Modal from '@/components/Modal'
import UserAvatar from '@/components/UserAvatar'

const MAX_MESSAGE_LENGTH = 1000

const ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function GroupAvatar() {
  return (
    <span
      aria-hidden
      className="border-line bg-surface-muted text-ink-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-full border"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="1.7" {...ICON_PROPS}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    </span>
  )
}

/**
 * 채팅방 — 메시지 조회·전송·삭제·방 topic 실시간 구독까지 구현.
 *
 * WebSocket 연결 자체는 여기서 만들지 않는다 — 앱 전역 1개(CLAUDE.md 규칙 5,
 * socket/stompClient.ts). 이 화면은 입장 시 방 topic만 구독하고 퇴장 시 해제한다
 * (useChatRoomLive → socket/useSubscription.ts). 연결이 안 돼있으면 전송 자체를
 * 막아둔다(아래 입력창 disabled 조건).
 */
export default function ChatRoomPage() {
  const { roomId: roomIdParam } = useParams()
  const roomId = Number(roomIdParam)
  const myUserId = useAuthStore((state) => state.userId)
  const socketStatus = useStompConnectionStatus()

  // 방 헤더(상대 닉네임/그룹명)는 대화 목록 캐시에서 찾는다 — 별도 "방 상세 조회" API가 없다.
  const { data: roomPages } = useChatRooms('')
  const rooms = roomPages?.pages.flatMap((page) => page.rooms)
  const room = rooms?.find((r) => r.room_id === roomId)
  // 메시지엔 sender_id만 오고 닉네임이 없다 — 그룹방에서 "누가 보냈는지" 표시하려고
  // 같은 방 응답의 counterparts(참여자 닉네임)로 조회 테이블을 만든다(API 추가 호출 없음).
  const senderNickname = new Map(room?.counterparts.map((c) => [c.user_id, c.nickname]))

  const {
    data,
    isPending,
    hasPreviousPage,
    isFetchingPreviousPage,
    fetchPreviousPage,
  } = useChatMessages(roomId)
  const {
    readPositions,
    pendingMessages,
    sendMessage,
    retryMessage,
    deletePendingMessage,
    errorMessage,
    dismissError,
  } = useChatRoomLive(roomId, room?.last_read_message_id, room?.counterparts)
  const { mutate: deleteMessage } = useDeleteChatMessage(roomId)

  // 방의 참여자 전원(나 포함) — "이 메시지를 아직 안 읽은 사람 수" 계산에 쓴다.
  const allMemberIds =
    room && myUserId !== null ? [myUserId, ...room.counterparts.map((c) => c.user_id)] : []

  // "새 메시지" 구분선 — 방에 들어온 시점의 내 읽음 위치(room.last_read_message_id)를
  // roomId별로 한 번만 캡처해서 고정한다. 캡처 없이 room.last_read_message_id를 매번
  // 그대로 쓰면, 입장하자마자 useChatMessages가 읽음을 발행해 위치가 바로 최신으로
  // 갱신돼버려서 구분선이 뜰 새도 없이 사라진다.
  const capturedReadBoundaryRef = useRef<{ roomId: number; value: number | null } | null>(null)
  useEffect(() => {
    if (room && capturedReadBoundaryRef.current?.roomId !== roomId) {
      capturedReadBoundaryRef.current = { roomId, value: room.last_read_message_id }
    }
  }, [roomId, room])
  const readBoundary =
    capturedReadBoundaryRef.current?.roomId === roomId
      ? capturedReadBoundaryRef.current.value
      : undefined

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  function handleDeleteMessage(messageId: number) {
    setConfirmDeleteId(messageId)
  }

  function confirmDelete() {
    if (confirmDeleteId !== null) deleteMessage(confirmDeleteId)
    setConfirmDeleteId(null)
  }

  const messages = data?.pages.flatMap((page) => page.messages) ?? []
  // 읽음 경계(readBoundary) 이후, 상대가 보낸 첫 메시지 앞에 구분선을 그린다. 내가 보낸
  // 메시지는 대상에서 뺀다 — 안 그러면 방금 내가 보낸 메시지 위에 구분선이 뜰 수 있다.
  const firstUnreadMessageId =
    readBoundary !== undefined
      ? messages.find((m) => m.sender_id !== myUserId && m.message_id > (readBoundary ?? 0))
          ?.message_id
      : undefined

  const scrollRef = useRef<HTMLDivElement>(null)
  const dividerRef = useRef<HTMLDivElement>(null)
  const hasScrolledToBottom = useRef(false)
  const prevScrollHeightRef = useRef(0)

  // "새 메시지 보기" 버튼은 누르면(=구분선으로 이동해서 봤으면) 다시 뜨지 않게 감춘다.
  // 방을 옮기면 다음 방의 안읽은 메시지에 대해 다시 보여야 하니 roomId가 바뀌면 리셋한다.
  const [unreadButtonDismissed, setUnreadButtonDismissed] = useState(false)
  useEffect(() => {
    setUnreadButtonDismissed(false)
  }, [roomId])

  function scrollToUnreadDivider() {
    dividerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setUnreadButtonDismissed(true)
  }

  // 초기 로드가 끝나면 맨 아래(최신 메시지)로 스크롤한다.
  useEffect(() => {
    if (!hasScrolledToBottom.current && messages.length > 0 && scrollRef.current) {
      hasScrolledToBottom.current = true
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages.length])

  // 과거 메시지를 위에 이어붙이면 그만큼 스크롤 위치를 보정한다 — 안 하면 붙는 순간
  // 화면이 맨 위로 튀어서, 방금 보던 메시지가 어디 갔는지 알 수 없게 된다.
  useEffect(() => {
    const el = scrollRef.current
    if (!el || prevScrollHeightRef.current === 0) return
    el.scrollTop += el.scrollHeight - prevScrollHeightRef.current
    prevScrollHeightRef.current = 0
  }, [messages.length])

  // 실시간으로 새 메시지가 도착했을 때(과거 페이징이 아닐 때), 이미 바닥 근처를 보고
  // 있었으면 새 메시지를 따라 같이 내려간다. 위로 스크롤해서 지난 대화를 읽는 중이면
  // 방해하지 않는다. 내가 보낸 메시지(pending)도 같은 방식으로 따라 내려간다.
  useEffect(() => {
    const el = scrollRef.current
    if (!el || !hasScrolledToBottom.current || prevScrollHeightRef.current !== 0) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    if (distanceFromBottom < 150) {
      el.scrollTop = el.scrollHeight
    }
  }, [messages.length, pendingMessages.length])

  const topSentinelRef = useIntersectionObserver(
    () => {
      if (!hasPreviousPage || isFetchingPreviousPage || !scrollRef.current) return
      prevScrollHeightRef.current = scrollRef.current.scrollHeight
      fetchPreviousPage()
    },
    { enabled: hasPreviousPage && !isFetchingPreviousPage },
  )

  const [draft, setDraft] = useState('')
  const canSend = draft.trim().length > 0 && draft.length <= MAX_MESSAGE_LENGTH && socketStatus === 'connected'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSend) return
    sendMessage(draft)
    setDraft('')
  }

  // 메시지 목록에 날짜 구분선을 끼워 넣는다 — sent_at에서 파생만 할 뿐 API 호출은 없다.
  let dayCursor = ''

  return (
    <div className="bg-surface flex h-full flex-col">
      <div className="border-line flex items-center gap-3 border-b px-4 py-3">
        {room?.room_type === 'GROUP' ? (
          <GroupAvatar />
        ) : (
          <UserAvatar
            user={{
              nickname: room?.counterparts[0]?.nickname,
              profile_image_url: room?.counterparts[0]?.profile_image_url,
            }}
            className="h-10 w-10"
          />
        )}
        <div className="min-w-0">
          <p className="text-ink truncate text-[15px] font-semibold tracking-[-0.01em]">
            {room ? roomDisplayName(room) : `채팅방 #${roomId}`}
          </p>
          {room?.room_type === 'GROUP' && (
            <p className="text-ink-subtle font-mono text-[11px]">
              참여자 {room.counterparts.length + 1}명
            </p>
          )}
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        {firstUnreadMessageId !== undefined && !unreadButtonDismissed && (
          <button
            type="button"
            onClick={scrollToUnreadDivider}
            className="bg-brand hover:bg-brand-hover absolute top-2 left-1/2 z-10 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-semibold text-white shadow-md transition-colors"
          >
            새 메시지 보기 ↓
          </button>
        )}

        <div ref={scrollRef} className="h-full overflow-y-auto p-4">
          {isPending && <p className="text-ink-muted text-center text-sm">불러오는 중...</p>}

          {hasPreviousPage && <div ref={topSentinelRef} className="h-1" />}
          {isFetchingPreviousPage && (
            <p className="text-ink-muted py-2 text-center text-sm">이전 메시지 불러오는 중...</p>
          )}

          <div className="flex flex-col gap-2">
            {messages.map((message) => {
              const isMine = message.sender_id === myUserId
              // 카카오톡처럼 "전체 인원 - 읽은 사람 수"를 보낸 사람뿐 아니라 방에 있는
              // 모두에게 똑같이 보여준다 — message.sender_id만 빼고, 나까지 포함한
              // allMemberIds 전원의 읽음 위치를 검사한다. 0이 되면(다 읽으면) 표시가 사라진다.
              //
              // DIRECT·GROUP 공통으로 켠다. readPositions는 이제 상대별 초기값을
              // room.counterparts[].last_read_message_id로 seed하므로(useChatRoomLive 참고,
              // feature/be-chat-counterpart-read) 새로고침해도 이미 읽은 메시지가 다시
              // 안읽음으로 보이지 않는다.
              const notReadCount = room
                ? allMemberIds.filter(
                    (id) => id !== message.sender_id && (readPositions.get(id) ?? 0) < message.message_id,
                  ).length
                : 0
              const dayLabel = formatDayLabel(message.sent_at)
              const showDayDivider = dayLabel !== dayCursor
              if (showDayDivider) dayCursor = dayLabel

              return (
                <Fragment key={message.message_id}>
                  {showDayDivider && (
                    <div className="my-2 flex items-center gap-3">
                      <div className="bg-line h-px flex-1" />
                      <span className="text-ink-subtle text-[11.5px] font-semibold tracking-[0.04em]">
                        {dayLabel}
                      </span>
                      <div className="bg-line h-px flex-1" />
                    </div>
                  )}
                  {message.message_id === firstUnreadMessageId && (
                    <div ref={dividerRef} className="my-2 flex items-center gap-2">
                      <div className="bg-line h-px flex-1" />
                      <span className="text-danger text-xs font-semibold">새 메시지</span>
                      <div className="bg-line h-px flex-1" />
                    </div>
                  )}
                  <div className={`flex items-end gap-1 ${isMine ? 'justify-end' : 'justify-start'}`}>
                    {/* 안 읽은 사람 수 — 보낸 사람뿐 아니라 방에 있는 모두에게 똑같이 보인다.
                        말풍선 바깥, 화면 중앙 쪽에 둔다(내 메시지는 왼쪽, 받은 메시지는 오른쪽). */}
                    {isMine && notReadCount > 0 && (
                      <span className="text-ink-subtle mb-0.5 text-[10px]">{notReadCount}</span>
                    )}
                    <div
                      className={
                        isMine
                          ? 'bg-[color-mix(in_srgb,var(--color-brand)_14%,var(--color-surface))] border-[color-mix(in_srgb,var(--color-brand)_48%,transparent)] text-ink max-w-[70%] rounded-2xl rounded-br-md border px-3 py-2 text-sm'
                          : 'bg-surface border-line text-ink max-w-[70%] rounded-2xl rounded-bl-md border px-3 py-2 text-sm shadow-sm'
                      }
                    >
                      {/* 그룹방에서만 — 1:1은 헤더에 상대가 이미 나와 있어 매 말풍선에 붙이면 중복. */}
                      {!isMine && room?.room_type === 'GROUP' && (
                        <p className="text-ink-subtle mb-0.5 text-[10px] font-semibold">
                          {senderNickname.get(message.sender_id) ?? '알 수 없음'}
                        </p>
                      )}
                      <p className={message.is_deleted ? 'italic opacity-70' : undefined}>
                        {message.content}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <p className="text-ink-subtle font-mono text-[10.5px] tabular-nums">
                          {formatTimeLabel(message.sent_at)}
                        </p>
                        {isMine && !message.is_deleted && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(message.message_id)}
                            className="text-ink-subtle text-[10px] hover:underline"
                          >
                            삭제
                          </button>
                        )}
                      </div>
                    </div>
                    {!isMine && notReadCount > 0 && (
                      <span className="text-ink-subtle mb-0.5 text-[10px]">{notReadCount}</span>
                    )}
                  </div>
                </Fragment>
              )
            })}

            {/* 에코로 아직 확정 안 된(또는 실패한) 내 메시지 — 항상 맨 뒤(최신)에 그린다. */}
            {pendingMessages.map((pending) => (
              <div key={pending.client_message_id} className="flex flex-col items-end gap-1">
                <div className="bg-[color-mix(in_srgb,var(--color-brand)_14%,var(--color-surface))] border-[color-mix(in_srgb,var(--color-brand)_48%,transparent)] text-ink max-w-[70%] rounded-2xl rounded-br-md border px-3 py-2 text-sm opacity-60">
                  <p>{pending.content}</p>
                </div>
                {pending.status === 'pending' && (
                  <span className="text-ink-subtle text-[10px]">전송 중...</span>
                )}
                {pending.status === 'failed' && (
                  <div className="flex items-center gap-2">
                    <span className="text-danger text-[10px]">전송 실패</span>
                    <button
                      type="button"
                      onClick={() => retryMessage(pending.client_message_id)}
                      className="text-brand text-[10px] hover:underline"
                    >
                      재전송
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePendingMessage(pending.client_message_id)}
                      className="text-ink-subtle text-[10px] hover:underline"
                    >
                      삭제
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 서버가 개인 에러 큐(/user/queue/errors)로 알려준 방금 요청의 실패 사유 —
          어느 pending 메시지 때문인지는 특정 못 해(payload에 상관관계 값이 없음) 특정
          말풍선이 아니라 입력창 위 공통 배너로 보여준다(useChatRoomLive 주석 참고). */}
      {errorMessage && (
        <div className="bg-danger flex items-center justify-between gap-2 px-4 py-2 text-sm text-white">
          <span>{errorMessage}</span>
          <button type="button" onClick={dismissError} className="text-xs whitespace-nowrap hover:underline">
            닫기
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="border-line bg-surface flex items-center gap-2 border-t px-4 py-3">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          aria-label="메시지 입력"
          placeholder={
            socketStatus === 'connected' ? '메시지를 입력하세요' : '연결되면 메시지를 보낼 수 있어요'
          }
          disabled={socketStatus !== 'connected'}
          className="border-line bg-surface text-ink flex-1 rounded-lg border px-3 py-2.5 text-sm disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="전송"
          className="bg-brand hover:bg-brand-hover flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white transition-colors disabled:opacity-50"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" strokeWidth="1.85" {...ICON_PROPS}>
            <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
            <path d="m21.854 2.147-10.94 10.939" />
          </svg>
        </button>
      </form>

      {confirmDeleteId !== null && (
        <Modal onClose={() => setConfirmDeleteId(null)} label="메시지 삭제 확인" className="max-w-xs">
          <p className="text-ink text-sm">메시지를 삭제할까요?</p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              className="border-line rounded-lg border px-3 py-1.5 text-sm hover:bg-surface-muted"
            >
              취소
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="bg-danger rounded-lg px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90"
            >
              삭제
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
