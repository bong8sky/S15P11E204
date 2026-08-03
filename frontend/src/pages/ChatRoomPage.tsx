import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'
import { useChatMessages, useChatRooms, useChatRoomLive } from '@/features/chat/hooks'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { formatRelativeTime } from '@/features/chat/format'
import { useStompConnectionStatus } from '@/socket/stompClient'

const MAX_MESSAGE_LENGTH = 1000

/**
 * 채팅방 — 메시지 조회·전송·방 topic 실시간 구독까지 구현.
 *
 * WebSocket 연결 자체는 여기서 만들지 않는다 — 앱 전역 1개(CLAUDE.md 규칙 5,
 * socket/stompClient.ts). 이 화면은 입장 시 방 topic만 구독하고 퇴장 시 해제한다
 * (useChatRoomLive → socket/useSubscription.ts).
 *
 * ⚠️ 백엔드에 WebSocket이 아직 없어 구독·전송 다 실제로 테스트는 못 해봤다. 연결이
 * 안 돼있으면 전송 자체를 막아둔다(아래 입력창 disabled 조건).
 */
export default function ChatRoomPage() {
  const { roomId: roomIdParam } = useParams()
  const roomId = Number(roomIdParam)
  const myUserId = useAuthStore((state) => state.userId)
  const socketStatus = useStompConnectionStatus()

  // 방 헤더(상대 닉네임)는 대화 목록 캐시에서 찾는다 — 별도 "방 상세 조회" API가 없다.
  const { data: rooms } = useChatRooms()
  const partner = rooms?.find((room) => room.room_id === roomId)?.participants[0]

  const {
    data,
    isPending,
    hasPreviousPage,
    isFetchingPreviousPage,
    fetchPreviousPage,
  } = useChatMessages(roomId)
  const {
    partnerLastReadMessageId,
    pendingMessages,
    sendMessage,
    retryMessage,
    deletePendingMessage,
  } = useChatRoomLive(roomId)

  const messages = data?.pages.flatMap((page) => page.messages) ?? []

  const scrollRef = useRef<HTMLDivElement>(null)
  const hasScrolledToBottom = useRef(false)
  const prevScrollHeightRef = useRef(0)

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

  return (
    <div className="mx-auto flex h-svh max-w-2xl flex-col">
      <div className="border-line flex items-center gap-3 border-b p-4">
        <Link to="/chat" className="text-ink-muted hover:text-ink text-sm">
          ← 목록
        </Link>
        <p className="text-ink font-semibold">{partner?.nickname ?? `채팅방 #${roomId}`}</p>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
        {isPending && <p className="text-ink-muted text-center text-sm">불러오는 중...</p>}

        {hasPreviousPage && <div ref={topSentinelRef} className="h-1" />}
        {isFetchingPreviousPage && (
          <p className="text-ink-muted py-2 text-center text-sm">이전 메시지 불러오는 중...</p>
        )}

        <div className="flex flex-col gap-2">
          {messages.map((message) => {
            const isMine = message.sender_id === myUserId
            // 내가 보낸 메시지 중, 상대가 읽은 마지막 지점(partnerLastReadMessageId)
            // 이하면 "읽음" 표시. 상대가 보낸 메시지에는 이 표시를 붙이지 않는다.
            const isReadByPartner =
              isMine &&
              partnerLastReadMessageId !== null &&
              message.message_id <= partnerLastReadMessageId
            return (
              <div
                key={message.message_id}
                className={`flex items-end gap-1 ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                {isMine && isReadByPartner && (
                  <span className="text-ink-subtle mb-0.5 text-[10px]">읽음</span>
                )}
                <div
                  className={
                    isMine
                      ? 'bg-brand max-w-[70%] rounded-2xl px-3 py-2 text-sm text-white'
                      : 'bg-surface-muted text-ink max-w-[70%] rounded-2xl px-3 py-2 text-sm'
                  }
                >
                  <p>{message.content}</p>
                  <p className={isMine ? 'mt-1 text-[10px] text-white/70' : 'text-ink-subtle mt-1 text-[10px]'}>
                    {formatRelativeTime(message.sent_at)}
                  </p>
                </div>
              </div>
            )
          })}

          {/* 에코로 아직 확정 안 된(또는 실패한) 내 메시지 — 항상 맨 뒤(최신)에 그린다. */}
          {pendingMessages.map((pending) => (
            <div key={pending.client_message_id} className="flex flex-col items-end gap-1">
              <div className="bg-brand max-w-[70%] rounded-2xl px-3 py-2 text-sm text-white opacity-50">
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

      <form onSubmit={handleSubmit} className="border-line flex items-end gap-2 border-t p-3">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={
            socketStatus === 'connected' ? '메시지를 입력하세요' : '연결되면 메시지를 보낼 수 있어요'
          }
          disabled={socketStatus !== 'connected'}
          className="border-line flex-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!canSend}
          className="bg-brand hover:bg-brand-hover rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap text-white transition-colors disabled:opacity-50"
        >
          전송
        </button>
      </form>
    </div>
  )
}
