import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from '@/components/Modal'
import { useAuthStore } from '@/stores/useAuthStore'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useFollowingList } from '@/features/profile/hooks'
import { useCreateChatRoom } from '../hooks'

const MIN_MEMBERS = 2

/**
 * "새 그룹 만들기" — 유저 검색 API가 아직 없어서(features/search 미구현), 이미 실제로
 * 동작하는 팔로잉 목록에서 2명 이상 골라 그룹방을 만드는 것으로 대신한다. 아무나 검색해서
 * 초대하는 게 아니라 "내가 팔로우하는 사람 중에서만" 고를 수 있다는 한계가 있다 — 진짜
 * 사용자 검색 API가 나오면 그때 범위를 넓힌다.
 */
export default function CreateGroupChatModal({ onClose }: { onClose: () => void }) {
  const myUserId = useAuthStore((state) => state.userId)
  const navigate = useNavigate()

  const { data, isPending, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useFollowingList(myUserId ?? undefined)
  const users = data?.pages.flatMap((page) => page.content) ?? []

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
      onError: () => setErrorMessage('그룹방을 만들지 못했습니다.'),
    })
  }

  return (
    <Modal onClose={onClose} label="새 그룹 만들기" className="flex max-w-md flex-col">
      <h2 className="text-ink mb-1 text-lg font-bold">새 그룹 만들기</h2>
      <p className="text-ink-muted mb-3 text-xs">
        팔로잉 중인 사람 중에서 {MIN_MEMBERS}명 이상 골라주세요.
      </p>

      <div className="flex max-h-80 flex-col gap-1 overflow-y-auto">
        {isPending && <p className="text-ink-muted text-sm">불러오는 중...</p>}

        {!isPending && users.length === 0 && (
          <p className="text-ink-muted text-sm">아직 팔로우한 사용자가 없어요.</p>
        )}

        {users.map((user) => (
          <label
            key={user.user_id}
            className="hover:bg-surface-muted flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2"
          >
            <input
              type="checkbox"
              checked={selected.has(user.user_id)}
              onChange={() => toggle(user.user_id)}
              className="shrink-0"
            />
            {user.profile_image_url ? (
              <img
                src={user.profile_image_url}
                alt=""
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="border-line bg-surface-muted text-ink-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-semibold">
                {(user.nickname ?? '?').charAt(0)}
              </div>
            )}
            <p className="text-ink flex-1 truncate text-sm font-medium">
              {user.nickname ?? '닉네임 미설정'}
            </p>
          </label>
        ))}

        {hasNextPage && <div ref={sentinelRef} className="h-1" />}
        {isFetchingNextPage && (
          <p className="text-ink-muted py-2 text-center text-xs">불러오는 중...</p>
        )}
      </div>

      {errorMessage && <p className="text-danger mt-2 text-sm">{errorMessage}</p>}

      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-ink-subtle text-xs">{selected.size}명 선택됨</p>
        <button
          type="button"
          onClick={handleCreate}
          disabled={selected.size < MIN_MEMBERS || isCreating}
          className="bg-brand hover:bg-brand-hover rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
        >
          그룹 만들기
        </button>
      </div>
    </Modal>
  )
}
