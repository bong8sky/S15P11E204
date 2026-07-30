import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Modal from '@/components/Modal'
import { useAuthStore } from '@/stores/useAuthStore'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import {
  useFollowerCount,
  useFollowerList,
  useFollowingCount,
  useFollowingList,
} from '../hooks'
import FollowButton from './FollowButton'

/**
 * 팔로워/팔로잉 목록 모달.
 *
 * 라우트로 열린다(`/users/:userId/followers`) — ProfilePage가 마운트된 채로 그 위에 얹힌다.
 * URL이 바뀌므로 뒤로가기로 닫히고, 링크 공유·새로고침도 동작한다.
 * ESC·외부 클릭 닫기·포커스 트랩은 공통 Modal이 처리한다.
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
  const title = tab === 'followers' ? '팔로워' : '팔로잉'

  const { data: followerCount } = useFollowerCount(userId)
  const { data: followingCount } = useFollowingCount(userId)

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
    <Modal onClose={close} label={title} className="flex max-w-md flex-col">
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
          팔로워 {followerCount ?? 0}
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
          팔로잉 {followingCount ?? 0}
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
            <Link to={`/users/${user.user_id}`} onClick={close} className="shrink-0">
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
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                to={`/users/${user.user_id}`}
                onClick={close}
                className="text-ink block text-sm font-medium hover:underline"
              >
                {user.nickname ?? '닉네임 미설정'}
              </Link>
              {user.introduce && (
                <p className="text-ink-muted truncate text-xs">{user.introduce}</p>
              )}
            </div>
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
    </Modal>
  )
}
