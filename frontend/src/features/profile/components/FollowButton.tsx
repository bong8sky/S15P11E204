import { useState } from 'react'
import { useToggleFollow } from '../hooks'

/**
 * 팔로우/언팔로우 토글 버튼.
 *
 * initialIsFollowing: 호출하는 쪽이 실제 팔로우 여부를 알면 넘겨서 정확한 초기 상태로
 * 그린다 (ProfilePage는 GET /api/users/{id}의 is_following, FollowListModal은 목록
 * 항목의 is_following). 안 넘기면 false로 시작.
 */
function FollowButton({
  userId,
  initialIsFollowing = false,
}: {
  userId: number
  initialIsFollowing?: boolean
}) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing)
  const { mutate, isPending } = useToggleFollow(userId)

  function handleClick() {
    const next = !isFollowing
    setIsFollowing(next)
    mutate(next, {
      onError: () => setIsFollowing(!next),
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className={
        isFollowing
          ? 'border-line hover:bg-surface-muted rounded-lg border px-3 py-2 text-sm whitespace-nowrap disabled:opacity-50'
          : 'bg-brand hover:bg-brand-hover rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-white transition-colors disabled:opacity-50'
      }
    >
      {isFollowing ? '언팔로우' : '팔로우'}
    </button>
  )
}

export default FollowButton
