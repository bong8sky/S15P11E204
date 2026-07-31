import { useState } from 'react'
import { Link } from 'react-router-dom'
import UserSearchModal from '@/features/chat/components/UserSearchModal'
import { useChatRooms } from '@/features/chat/hooks'
import { formatRelativeTime } from '@/features/chat/format'

/** 뱃지 99 초과는 "99+"로 프론트에서 처리 (명세 note). */
function formatUnreadCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}

export default function ChatListPage() {
  const [isSearchOpen, setSearchOpen] = useState(false)
  const { data: rooms, isPending } = useChatRooms()

  return (
    <>
      <div className="mx-auto max-w-2xl p-8">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-ink text-xl font-bold">대화 목록</h1>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="bg-brand hover:bg-brand-hover rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors"
          >
            새 대화
          </button>
        </div>

        {isPending && <p className="text-ink-muted text-sm">불러오는 중...</p>}

        {!isPending && rooms?.length === 0 && (
          <p className="text-ink-muted text-sm">아직 대화가 없어요. "새 대화"로 시작해보세요.</p>
        )}

        <div className="flex flex-col">
          {rooms?.map((room) => {
            const partner = room.participants[0]
            return (
              <Link
                key={room.room_id}
                to={`/chat/${room.room_id}`}
                className="hover:bg-surface-muted flex items-center gap-3 rounded-lg px-2 py-3 transition-colors"
              >
                {partner?.profile_image_url ? (
                  <img
                    src={partner.profile_image_url}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="border-line bg-surface-muted text-ink-muted flex h-12 w-12 shrink-0 items-center justify-center rounded-full border font-semibold">
                    {(partner?.nickname ?? '?').charAt(0)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-ink truncate text-sm font-medium">
                    {partner?.nickname ?? '닉네임 미설정'}
                  </p>
                  <p className="text-ink-muted truncate text-xs">{room.last_message.content}</p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-ink-subtle text-xs">
                    {formatRelativeTime(room.last_message.sent_at)}
                  </span>
                  {room.unread_count > 0 && (
                    <span className="bg-brand rounded-full px-1.5 py-0.5 text-xs font-semibold text-white">
                      {formatUnreadCount(room.unread_count)}
                    </span>
                  )}
                </div>
              </Link>
            )
          })}
        </div>

        <p className="text-ink-subtle mt-6 text-xs">
          새 메시지 실시간 반영(개인 큐 push)은 아직 미구현 — 지금은 진입 시 스냅샷만 보여줌.
        </p>
      </div>

      {isSearchOpen && <UserSearchModal onClose={() => setSearchOpen(false)} />}
    </>
  )
}
