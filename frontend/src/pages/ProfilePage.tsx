import { Link, Outlet, useParams } from 'react-router-dom'
import PageStub from '@/components/PageStub'
import { getErrorMessage } from '@/api/errors'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useAuthStore } from '@/stores/useAuthStore'
import { useToastStore } from '@/stores/useToastStore'
import {
  useFollowerCount,
  useFollowingCount,
  useUserPosts,
  useUserProfile,
} from '@/features/profile/hooks'
import FollowButton from '@/features/profile/components/FollowButton'
import StartChatButton from '@/features/chat/components/StartChatButton'
import GithubSummary from '@/features/profile/components/GithubSummary'
import AchievementBadges from '@/features/profile/components/AchievementBadges'
import TechStackRow from '@/features/profile/components/TechStackRow'
import { redirectToGithubAuthorize } from '@/features/profile/github-oauth'
import { useGithubConnectResult } from '@/features/profile/useGithubConnectResult'

/**
 * 프로필 (정보 + 기술스택·잔디 + 게시글 3열 그리드).
 *
 * 내 프로필과 타인 프로필이 같은 라우트를 쓴다 — userId가 내 ID면 '프로필 편집',
 * 아니면 '팔로우/언팔로우' 버튼을 노출한다. 사이드바 '프로필'은 /users/me로 보내고,
 * 여기서 'me'를 로그인한 내 user_id로 해석한다.
 *
 * <Outlet />은 팔로워/팔로잉 목록 모달 자리다. 이 페이지가 마운트된 채로 모달만 얹힌다.
 */
export default function ProfilePage() {
  useGithubConnectResult()
  const { userId: rawUserId } = useParams()
  const myUserId = useAuthStore((state) => state.userId)
  const userId = rawUserId === 'me' ? (myUserId ?? undefined) : Number(rawUserId)
  const isOwnProfile = myUserId !== null && userId === myUserId

  const { data: profile, isPending, isError } = useUserProfile(userId)
  const { data: followerCount } = useFollowerCount(userId)
  const { data: followingCount } = useFollowingCount(userId)
  const {
    data: postsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useUserPosts(userId)
  const posts = postsData?.pages.flatMap((page) => page.items) ?? []
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })
  const showToast = useToastStore((state) => state.show)

  async function handleConnectGithub() {
    try {
      await redirectToGithubAuthorize()
    } catch (error) {
      showToast('error', getErrorMessage(error, 'GitHub 연동을 시작하지 못했습니다.'))
    }
  }

  return (
    <>
      <div className="mx-auto max-w-2xl p-8">
        {isPending && <p className="text-ink-muted text-sm">불러오는 중...</p>}
        {isError && (
          <p className="text-ink-muted text-sm">프로필을 불러오지 못했습니다.</p>
        )}

        {profile && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-4">
              {profile.profile_image_url ? (
                <img
                  src={profile.profile_image_url}
                  alt={profile.nickname ?? '프로필 이미지'}
                  className="border-line h-16 w-16 rounded-full border object-cover"
                />
              ) : (
                <div className="border-line bg-surface text-ink-muted flex h-16 w-16 items-center justify-center rounded-full border text-xl font-semibold">
                  {(profile.nickname ?? profile.email ?? '?').charAt(0)}
                </div>
              )}
              <div>
                <p className="text-ink text-lg font-bold">
                  {profile.nickname ?? '닉네임 미설정'}
                </p>
                {profile.email && (
                  <p className="text-ink-muted text-sm">{profile.email}</p>
                )}
                <div className="text-ink-muted mt-1 flex gap-3 text-sm">
                  <Link to={`/users/${rawUserId}/followers`} className="hover:underline">
                    팔로워 {followerCount ?? 0}
                  </Link>
                  <Link to={`/users/${rawUserId}/following`} className="hover:underline">
                    팔로잉 {followingCount ?? 0}
                  </Link>
                </div>
              </div>

              {isOwnProfile ? (
                <div className="ml-auto flex flex-col items-stretch gap-2">
                  <Link
                    to="/settings/profile"
                    className="border-line hover:bg-surface-muted rounded-lg border px-3 py-2 text-center text-sm whitespace-nowrap"
                  >
                    프로필 수정
                  </Link>
                  <button
                    type="button"
                    onClick={handleConnectGithub}
                    className="border-line hover:bg-surface-muted rounded-lg border px-3 py-2 text-center text-sm whitespace-nowrap"
                  >
                    GitHub 연동
                  </button>
                </div>
              ) : (
                userId !== undefined && (
                  <div className="ml-auto flex items-start gap-2">
                    <StartChatButton userId={userId} />
                    <FollowButton userId={userId} />
                  </div>
                )
              )}
            </div>

            {profile.introduce && (
              <p className="text-ink text-sm">{profile.introduce}</p>
            )}

            {/* 시안 순서: 한줄소개 → 기술 스택 → 업적 배지 → GitHub 활동 */}
            {userId !== undefined && <TechStackRow userId={userId} />}

            {userId !== undefined && <AchievementBadges userId={userId} />}

            {userId !== undefined && <GithubSummary userId={userId} />}

            {posts.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-1">
                {posts.map((post) => (
                  <Link
                    key={post.post_id}
                    to={`/posts/${post.post_id}`}
                    className="bg-surface-muted aspect-square overflow-hidden"
                  >
                    {post.thumbnail_url ? (
                      <img
                        src={post.thumbnail_url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="border-line h-full w-full border" />
                    )}
                  </Link>
                ))}
              </div>
            )}
            {/* 그리드 무한 스크롤 센티널 — 뷰포트에 들어오면 다음 15개(5줄)를 받는다. */}
            <div ref={sentinelRef} aria-hidden className="h-px" />
            {isFetchingNextPage && (
              <p className="text-ink-subtle py-3 text-center text-sm">
                더 불러오는 중...
              </p>
            )}
          </div>
        )}
      </div>

      <PageStub
        title="프로필 (나머지)"
        route="/users/:userId"
        note="업적 배지는 게시·받은 좋아요·GitHub 3축만 구현(프론트에서 직접 집계). 댓글 활동 축은
          '내가 쓴 댓글' 집계 API가 백엔드에 없어 보류. 레벨 게이지는 아직 미구현."
      />
      <Outlet />
    </>
  )
}
