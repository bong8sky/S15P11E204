import { NavLink } from 'react-router-dom'
import { useChatRooms } from '../hooks'
import { formatRelativeTime } from '../format'

/** 뱃지 99 초과는 "99+"로 프론트에서 처리 (명세 note). */
function formatUnreadCount(count: number): string {
  return count > 99 ? '99+' : String(count)
}

/**
 * 대화 목록 패널 — 좌측에 항상 떠 있고, 방을 고르면 우측(Outlet)만 바뀐다.
 * (pages/ChatListPage.tsx가 레이아웃, 이 컴포넌트가 목록 자체)
 */
export default function ChatRoomList() {
  const { data: rooms, isPending } = useChatRooms()

  return (
    <div className="flex h-full flex-col">
      <div className="border-line border-b p-4">
        <h1 className="text-ink text-lg font-bold">대화 목록</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isPending && <p className="text-ink-muted p-2 text-sm">불러오는 중...</p>}

        {!isPending && rooms?.length === 0 && (
          <p className="text-ink-muted p-2 text-sm">
            아직 대화가 없어요. 상대방 프로필에서 "메시지 보내기"로 시작해보세요.
          </p>
        )}

        <div className="flex flex-col">
          {rooms?.map((room) => {
            const partner = room.participants[0]
            return (
              <NavLink
                key={room.room_id}
                to={`/chat/${room.room_id}`}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 rounded-lg px-2 py-3 transition-colors',
                    isActive ? 'bg-brand-subtle' : 'hover:bg-surface-muted',
                  ].join(' ')
                }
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
              </NavLink>
            )
          })}
        </div>
      </div>

      <p className="text-ink-subtle border-line border-t p-2 text-xs">
        새 메시지 실시간 반영(개인 큐 push)은 아직 미구현 — 지금은 진입 시 스냅샷만 보여줌.
      </p>
    </div>
  )
}
