import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useFollowerList, useFollowingList } from '../hooks'
import FollowButton from './FollowButton'

/**
 * 팔로워/팔로잉 목록 모달.
 *
 * 라우트로 열린다(`/users/:userId/followers`) — ProfilePage가 마운트된 채로 그 위에 얹힌다.
 * URL이 바뀌므로 뒤로가기로 닫히고, 링크 공유·새로고침도 동작한다.
 *
 * 명세: 탭 전환 · 20명씩 무한 스크롤 · ESC/외부 클릭 닫기
 *       빈 상태 "아직 팔로워가 없어요" / "아직 팔로우한 사용자가 없어요"
 */
export default function FollowListModal({ tab }: { tab: 'followers' | 'following' }) {
  const { userId: rawUserId } = useParams()
  const myUserId = useAuthStore((state) => state.userId)
  const userId = rawUserId === 'me' ? (myUserId ?? undefined) : Number(rawUserId)
  const navigate = useNavigate()

  const close = () => navigate(`/users/${rawUserId}`, { replace: true })

  // ESC로 닫기
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') navigate(`/users/${rawUserId}`, { replace: true })
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [navigate, rawUserId])

  const followingQuery = useFollowingList(tab === 'following' ? userId : undefined)
  const followerQuery = useFollowerList(tab === 'followers' ? userId : undefined)
  const { data, isPending, hasNextPage, fetchNextPage, isFetchingNextPage } =
    tab === 'following' ? followingQuery : followerQuery

  const users = data?.pages.flatMap((page) => page.content) ?? []

  // 목록 맨 아래 sentinel이 보이면 다음 페이지를 부른다.
  const { ref: sentinelRef, isIntersecting } = useIntersectionObserver<HTMLDivElement>()
  useEffect(() => {
    if (isIntersecting && hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [isIntersecting, hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={close}
    >
      <div
        className="bg-surface flex w-full max-w-md flex-col rounded-xl p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-line mb-3 flex gap-4 border-b">
          <Link
            to={`/users/${rawUserId}/followers`}
            replace
            className={
              tab === 'followers'
                ? 'border-brand text-ink -mb-px border-b-2 pb-2 text-sm font-semibold'
                : 'text-ink-muted hover:text-ink pb-2 text-sm'
            }
          >
            팔로워
          </Link>
          <Link
            to={`/users/${rawUserId}/following`}
            replace
            className={
              tab === 'following'
                ? 'border-brand text-ink -mb-px border-b-2 pb-2 text-sm font-semibold'
                : 'text-ink-muted hover:text-ink pb-2 text-sm'
            }
          >
            팔로잉
          </Link>
        </div>

        <div className="flex max-h-96 flex-col gap-1 overflow-y-auto">
          {isPending && <p className="text-ink-muted text-sm">불러오는 중...</p>}

          {!isPending && users.length === 0 && (
            <p className="text-ink-muted text-sm">
              {tab === 'followers' ? '아직 팔로워가 없어요' : '아직 팔로우한 사용자가 없어요'}
            </p>
          )}

          {users.map((user) => (
            <div key={user.user_id} className="flex items-center gap-3 py-2">
              {user.profile_image_url ? (
                <img
                  src={user.profile_image_url}
                  alt={user.nickname ?? '프로필 이미지'}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="border-line bg-surface-muted text-ink-muted flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold">
                  {(user.nickname ?? '?').charAt(0)}
                </div>
              )}
              <Link
                to={`/users/${user.user_id}`}
                onClick={close}
                className="text-ink flex-1 text-sm font-medium hover:underline"
              >
                {user.nickname ?? '닉네임 미설정'}
              </Link>
              {myUserId !== user.user_id && (
                <FollowButton
                  userId={user.user_id}
                  initialIsFollowing={user.is_following}
                />
              )}
            </div>
          ))}

          {/* 무한 스크롤 트리거. 눈에 안 보여도 되고, 다음 페이지 있을 때만 관찰 대상으로 둔다. */}
          {hasNextPage && <div ref={sentinelRef} className="h-1" />}
          {isFetchingNextPage && (
            <p className="text-ink-muted py-2 text-center text-sm">불러오는 중...</p>
          )}
        </div>

        <button
          type="button"
          onClick={close}
          className="text-ink-muted hover:text-ink mt-4 text-sm"
        >
          닫기
        </button>
      </div>
    </div>
  )
}
