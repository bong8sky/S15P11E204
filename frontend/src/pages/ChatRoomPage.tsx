import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'
import { useChatMessages, useChatRooms } from '@/features/chat/hooks'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { formatRelativeTime } from '@/features/chat/format'

/**
 * 채팅방 — 메시지 조회까지만 구현(읽기 전용). 전송·WebSocket 실시간 수신은 다음 단계.
 *
 * WebSocket 연결은 여기서 만들지 않는다 — 앱 전역 1개(CLAUDE.md 규칙 5).
 * 이 화면은 나중에 입장 시 방 topic 구독을 등록하고 퇴장 시 해제만 하게 된다.
 */
export default function ChatRoomPage() {
  const { roomId: roomIdParam } = useParams()
  const roomId = Number(roomIdParam)
  const myUserId = useAuthStore((state) => state.userId)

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

  const topSentinelRef = useIntersectionObserver(
    () => {
      if (!hasPreviousPage || isFetchingPreviousPage || !scrollRef.current) return
      prevScrollHeightRef.current = scrollRef.current.scrollHeight
      fetchPreviousPage()
    },
    { enabled: hasPreviousPage && !isFetchingPreviousPage },
  )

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
            return (
              <div key={message.message_id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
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
        </div>
      </div>
    </div>
  )
}
