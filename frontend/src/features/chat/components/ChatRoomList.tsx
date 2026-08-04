import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useChatRooms } from '../hooks'
import { formatRelativeTime, formatUnreadCount, roomDisplayName } from '../format'
import { useDebounce } from '@/hooks/useDebounce'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import CreateGroupChatModal from './CreateGroupChatModal'

/**
 * 대화 목록 패널 — 좌측에 항상 떠 있고, 방을 고르면 우측(Outlet)만 바뀐다.
 * (pages/ChatListPage.tsx가 레이아웃, 이 컴포넌트가 목록 자체)
 *
 * keyword로 참여자 이름 검색(300ms 디바운스) + 20개 단위 무한 스크롤.
 */
export default function ChatRoomList() {
  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebounce(keyword, 300)
  const [isGroupModalOpen, setGroupModalOpen] = useState(false)

  const {
    data,
    isPending,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useChatRooms(debouncedKeyword)
  const rooms = data?.pages.flatMap((page) => page.rooms) ?? []

  const bottomSentinelRef = useIntersectionObserver(() => fetchNextPage(), {
    enabled: !!hasNextPage && !isFetchingNextPage,
  })

  return (
    <div className="flex h-full flex-col">
      <div className="border-line flex flex-col gap-3 border-b p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-ink text-lg font-bold">대화 목록</h1>
          <button
            type="button"
            onClick={() => setGroupModalOpen(true)}
            className="text-brand text-xs font-semibold hover:underline"
          >
            새 그룹 만들기
          </button>
        </div>
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="이름으로 대화 검색"
          className="border-line rounded-lg border px-3 py-1.5 text-sm"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isPending && <p className="text-ink-muted p-2 text-sm">불러오는 중...</p>}

        {!isPending && rooms.length === 0 && debouncedKeyword && (
          <p className="text-ink-muted p-2 text-sm">"{debouncedKeyword}" 검색 결과가 없어요.</p>
        )}

        {!isPending && rooms.length === 0 && !debouncedKeyword && (
          <p className="text-ink-muted p-2 text-sm">
            아직 대화가 없어요. 상대방 프로필에서 "메시지 보내기"로 시작해보세요.
          </p>
        )}

        <div className="flex flex-col">
          {rooms.map((room) => {
            const partner = room.counterparts[0]
            const displayName = roomDisplayName(room)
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
                {room.room_type === 'DIRECT' && partner?.profile_image_url ? (
                  <img
                    src={partner.profile_image_url}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="border-line bg-surface-muted text-ink-muted flex h-12 w-12 shrink-0 items-center justify-center rounded-full border font-semibold">
                    {displayName.charAt(0)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-ink truncate text-sm font-medium">{displayName}</p>
                  <p className="text-ink-muted truncate text-xs">
                    {room.last_message?.content ?? '아직 메시지가 없어요'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1">
                  {room.last_message && (
                    <span className="text-ink-subtle text-xs">
                      {formatRelativeTime(room.last_message.sent_at)}
                    </span>
                  )}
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

        {hasNextPage && <div ref={bottomSentinelRef} className="h-1" />}
        {isFetchingNextPage && (
          <p className="text-ink-muted py-2 text-center text-xs">더 불러오는 중...</p>
        )}
      </div>

      <p className="text-ink-subtle border-line border-t p-2 text-xs">
        새 메시지 실시간 반영(개인 큐 push)은 아직 미구현 — 지금은 진입 시 스냅샷만 보여줌.
      </p>

      {isGroupModalOpen && (
        <CreateGroupChatModal onClose={() => setGroupModalOpen(false)} />
      )}
    </div>
  )
}
