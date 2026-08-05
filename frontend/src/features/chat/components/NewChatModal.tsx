import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from '@/components/Modal'
import UserAvatar from '@/components/UserAvatar'
import { useAuthStore } from '@/stores/useAuthStore'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useFollowingList } from '@/features/profile/hooks'
import { useCreateChatRoom } from '../hooks'

const ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/**
 * "새 대화 시작" — 1명을 고르면 1:1 대화, 2명 이상 고르면 그룹 채팅이 시작된다.
 * 백엔드 POST /api/chat/rooms가 target_user_ids 원소 수로 DIRECT/GROUP을 가르므로
 * (features/chat/types.ts CreateChatRoomRequest 주석), 프론트도 같은 요청 하나로 두 경우를
 * 다 처리한다 — 인원수에 따라 별도 엔드포인트를 부르지 않는다.
 *
 * 유저 검색 API가 아직 없어서(features/search 미구현), 이미 실제로 동작하는 팔로잉
 * 목록에서 고르는 것으로 대신한다. 아무나 검색해서 시작하는 게 아니라 "내가 팔로우하는
 * 사람 중에서만" 고를 수 있다는 한계가 있다 — 진짜 사용자 검색 API가 나오면 그때 범위를 넓힌다.
 *
 * 검색창은 서버 API가 아니라, 이미 불러온(무한 스크롤로 로드된) 팔로잉 페이지들을
 * 클라이언트에서 닉네임으로 필터링한다 — 아직 안 불러온 뒤쪽 페이지는 검색에 안 잡힌다.
 */
export default function NewChatModal({ onClose }: { onClose: () => void }) {
  const myUserId = useAuthStore((state) => state.userId)
  const navigate = useNavigate()

  const { data, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useFollowingList(myUserId ?? undefined)
  const allUsers = useMemo(() => data?.pages.flatMap((page) => page.content) ?? [], [data])

  const [query, setQuery] = useState('')
  const trimmedQuery = query.trim().toLowerCase()
  const users = trimmedQuery
    ? allUsers.filter((user) => (user.nickname ?? '').toLowerCase().includes(trimmedQuery))
    : allUsers
  const isSearchEmpty = trimmedQuery.length > 0 && users.length === 0

  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  const [selected, setSelected] = useState<Set<number>>(new Set())
  const { mutate: createRoom, isPending: isCreating } = useCreateChatRoom()
  const [errorMessage, setErrorMessage] = useState('')

  function toggle(userId: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })
  }

  function handleCreate() {
    setErrorMessage('')
    createRoom([...selected], {
      onSuccess: (room) => {
        onClose()
        navigate(`/chat/${room.room_id}`)
      },
      onError: () =>
        setErrorMessage(
          selected.size === 1 ? '대화를 시작하지 못했습니다.' : '그룹방을 만들지 못했습니다.',
        ),
    })
  }

  const selectedUsers = allUsers.filter((user) => selected.has(user.user_id))
  const createLabel = selected.size >= 2 ? '그룹 만들기' : '대화 시작하기'

  return (
    <Modal onClose={onClose} label="새 대화 시작" className="flex max-w-md flex-col">
      <h2 className="text-ink mb-1 text-lg font-bold tracking-[-0.02em]">새 대화 시작</h2>
      <p className="text-ink-muted mb-4 text-xs leading-relaxed">
        팔로잉 중인 사람만 선택할 수 있어요. 1명을 선택하면 1:1 대화가, 2명 이상 선택하면 그룹
        채팅이 시작돼요.
      </p>

      <div className="mb-3 flex items-baseline gap-2">
        <span className="text-ink text-[13px] font-semibold">대화 상대</span>
        <span className="text-ink-subtle font-mono text-[11px] tabular-nums">
          {selected.size}명 선택됨
        </span>
      </div>

      {selectedUsers.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {selectedUsers.map((user) => (
            <span
              key={user.user_id}
              className="border-brand bg-brand-subtle flex items-center gap-1.5 rounded-full border py-1 pr-1.5 pl-1 text-xs"
            >
              <UserAvatar user={user} className="h-5 w-5" />
              {user.nickname ?? '닉네임 미설정'}
              <button
                type="button"
                aria-label={`${user.nickname ?? '사용자'} 선택 해제`}
                onClick={() => toggle(user.user_id)}
                className="text-brand hover:bg-brand/10 flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" strokeWidth="2.5" {...ICON_PROPS}>
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative mb-3">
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
          aria-label="팔로잉 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="이름으로 검색"
          className="border-line bg-surface text-ink w-full rounded-lg border py-2 pr-3 pl-9 text-sm"
        />
      </div>

      <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
        {isPending && <p className="text-ink-muted text-sm">불러오는 중...</p>}

        {!isPending && allUsers.length === 0 && (
          <p className="text-ink-muted text-sm">아직 팔로우한 사용자가 없어요.</p>
        )}

        {users.map((user) => {
          const isSelected = selected.has(user.user_id)
          return (
            <button
              key={user.user_id}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${user.nickname ?? '닉네임 미설정'} ${isSelected ? '선택 해제' : '선택'}`}
              onClick={() => toggle(user.user_id)}
              className={[
                'flex items-center gap-3 rounded-lg border px-2 py-2 text-left transition-colors',
                isSelected ? 'border-brand bg-brand-subtle' : 'border-transparent hover:bg-surface-muted',
              ].join(' ')}
            >
              <UserAvatar user={user} className="h-10 w-10" />
              <p className="text-ink flex-1 truncate text-sm font-medium">
                {user.nickname ?? '닉네임 미설정'}
              </p>
              <span
                aria-hidden
                className={[
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                  isSelected ? 'bg-brand border-brand text-white' : 'border-line-strong',
                ].join(' ')}
              >
                {isSelected && (
                  <svg width="12" height="12" viewBox="0 0 24 24" strokeWidth="3" {...ICON_PROPS}>
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </span>
            </button>
          )
        })}

        {isSearchEmpty && (
          <p className="text-ink-muted py-6 text-center text-sm">
            팔로잉 중에 일치하는 사람이 없어요.
          </p>
        )}

        {hasNextPage && <div ref={sentinelRef} className="h-1" />}
        {isFetchingNextPage && (
          <p className="text-ink-muted py-2 text-center text-xs">불러오는 중...</p>
        )}
      </div>

      {errorMessage && <p className="text-danger mt-2 text-sm">{errorMessage}</p>}

      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="text-ink-subtle hover:text-ink rounded-lg px-3 py-2 text-sm"
        >
          취소
        </button>
        <button
          type="button"
          onClick={handleCreate}
          disabled={selected.size === 0 || isCreating}
          className="bg-brand hover:bg-brand-hover rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
        >
          {createLabel}
        </button>
      </div>
    </Modal>
  )
}
