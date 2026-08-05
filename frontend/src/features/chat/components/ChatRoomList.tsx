import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useChatRooms } from '../hooks'
import { formatRelativeTime, formatUnreadCount, roomDisplayName } from '../format'
import { useDebounce } from '@/hooks/useDebounce'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import UserAvatar from '@/components/UserAvatar'
import CreateGroupChatModal from './CreateGroupChatModal'

const ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function GroupAvatar({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`${className} border-line bg-surface-muted text-ink-muted flex shrink-0 items-center justify-center rounded-full border`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" strokeWidth="1.7" {...ICON_PROPS}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    </span>
  )
}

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
        <div className="flex items-center gap-2">
          <h1 className="text-ink text-[17px] font-bold tracking-tight">최근 대화</h1>
          {rooms.length > 0 && (
            <span className="text-ink-subtle font-mono text-[11px] tabular-nums">
              {rooms.length}개
            </span>
          )}
          <button
            type="button"
            aria-label="새 그룹 채팅"
            onClick={() => setGroupModalOpen(true)}
            className="border-line text-ink-muted hover:bg-surface-muted hover:text-ink ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" strokeWidth="1.75" {...ICON_PROPS}>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" x2="19" y1="8" y2="14" />
              <line x1="22" x2="16" y1="11" y2="11" />
            </svg>
          </button>
        </div>
        <div className="relative">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            strokeWidth="1.75"
            {...ICON_PROPS}
            className="text-ink-subtle pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            aria-label="대화 검색"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="이름으로 대화 검색"
            className="border-line bg-surface text-ink w-full rounded-lg border py-2 pr-3 pl-9 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isPending && <p className="text-ink-muted p-4 text-sm">불러오는 중...</p>}

        {!isPending && rooms.length === 0 && debouncedKeyword && (
          <p className="text-ink-muted p-4 text-sm">"{debouncedKeyword}" 검색 결과가 없어요.</p>
        )}

        {!isPending && rooms.length === 0 && !debouncedKeyword && (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              {...ICON_PROPS}
              className="text-ink-subtle/60"
            >
              <path d="M8 12h.01" />
              <path d="M12 12h.01" />
              <path d="M16 12h.01" />
              <path d="M21 12c0 4.418-4.03 8-9 8a9.9 9.9 0 0 1-4.2-.9L3 21l1.9-4.1A7.6 7.6 0 0 1 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z" />
            </svg>
            <p className="text-ink-muted text-sm">
              아직 대화가 없어요. 상대방 프로필에서 "메시지 보내기"로 시작해보세요.
            </p>
          </div>
        )}

        <div className="flex flex-col">
          {rooms.map((room) => {
            const partner = room.counterparts[0]
            const displayName = roomDisplayName(room)
            const isGroup = room.room_type === 'GROUP'
            return (
              <NavLink
                key={room.room_id}
                to={`/chat/${room.room_id}`}
                className={({ isActive }) =>
                  [
                    'border-line flex items-center gap-3 border-b px-4 py-3 transition-colors',
                    isActive
                      ? 'bg-brand-subtle shadow-[inset_3px_0_0_var(--color-brand)]'
                      : 'hover:bg-surface-muted',
                  ].join(' ')
                }
              >
                {isGroup ? (
                  <GroupAvatar />
                ) : (
                  <UserAvatar user={{ nickname: partner?.nickname, profile_image_url: partner?.profile_image_url }} className="h-12 w-12" />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <p className="text-ink truncate text-sm font-semibold">{displayName}</p>
                    {isGroup && (
                      <span className="border-line text-ink-subtle font-mono shrink-0 rounded border px-1 text-[10px]">
                        {room.counterparts.length + 1}명
                      </span>
                    )}
                    {room.last_message && (
                      <span className="text-ink-subtle font-mono ml-auto shrink-0 text-[10.5px] tabular-nums">
                        {formatRelativeTime(room.last_message.sent_at)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <p
                      className={[
                        'min-w-0 flex-1 truncate text-[13px]',
                        room.unread_count > 0 ? 'text-ink font-medium' : 'text-ink-muted',
                      ].join(' ')}
                    >
                      {room.last_message?.content ?? '아직 메시지가 없어요'}
                    </p>
                    {room.unread_count > 0 && (
                      <span
                        aria-label={`읽지 않은 메시지 ${room.unread_count}건`}
                        className="bg-brand font-mono shrink-0 rounded-full px-1.5 py-0.5 text-[10.5px] leading-none font-semibold text-white tabular-nums"
                      >
                        {formatUnreadCount(room.unread_count)}
                      </span>
                    )}
                  </div>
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

      {isGroupModalOpen && (
        <CreateGroupChatModal onClose={() => setGroupModalOpen(false)} />
      )}
    </div>
  )
}
