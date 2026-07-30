import { useEffect, useRef, useState } from 'react'
import { useFollowStatus, useToggleFollow } from '../hooks'

/**
 * 팔로우/언팔로우 토글 버튼.
 *
 * initialIsFollowing: 호출하는 쪽이 실제 팔로우 여부를 이미 알면(FollowListModal —
 * 목록 항목에 is_following이 같이 온다) 넘긴다. 그러면 이 버튼은 따로 조회하지 않는다.
 * 안 넘기면(ProfilePage) GET /api/users/{id}/follow(팔로우 상태 단건 조회)를 직접
 * 불러서 초기 상태를 채운다 — 목록처럼 항목마다 있는 게 아니라 프로필 페이지에
 * 버튼이 하나뿐이라 이 정도 조회는 괜찮다.
 */
function FollowButton({
  userId,
  initialIsFollowing,
}: {
  userId: number
  initialIsFollowing?: boolean
}) {
  const shouldFetchStatus = initialIsFollowing === undefined
  const { data: status } = useFollowStatus(userId, shouldFetchStatus)

  const [isFollowing, setIsFollowing] = useState(initialIsFollowing ?? false)
  // 조회 결과가 늦게 도착했을 때 그 사이 사용자가 이미 누른 낙관적 상태를 덮어쓰지
  // 않도록, 최초 1회만 반영한다 (ProfileSettingsForm의 pre-fill과 같은 패턴).
  const hasAppliedStatus = useRef(false)
  useEffect(() => {
    if (status && !hasAppliedStatus.current) {
      hasAppliedStatus.current = true
      setIsFollowing(status.is_following)
    }
  }, [status])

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
