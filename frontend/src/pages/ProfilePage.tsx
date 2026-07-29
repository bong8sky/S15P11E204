import { Outlet, useParams } from 'react-router-dom'
import PageStub from '@/components/PageStub'
import { useAuthStore } from '@/stores/useAuthStore'
import { useUserProfile } from '@/features/profile/hooks'

/**
 * 프로필 (정보 + 게시글 3열 그리드).
 *
 * 내 프로필과 타인 프로필이 같은 라우트를 쓴다 — userId가 내 ID면 '프로필 편집',
 * 아니면 '팔로우/언팔로우' 버튼을 노출한다. 사이드바 '프로필'은 /users/me로 보내고,
 * 여기서 'me'를 로그인한 내 user_id로 해석한다.
 *
 * 기본 정보(닉네임·프로필 이미지·이메일)까지만 구현 상태. 게시글 그리드·팔로우 수·
 * GitHub 연동은 아직 PageStub으로 남겨뒀다.
 *
 * <Outlet />은 팔로워/팔로잉 목록 모달 자리다. 이 페이지가 마운트된 채로 모달만 얹힌다.
 */
export default function ProfilePage() {
  const { userId: rawUserId } = useParams()
  const myUserId = useAuthStore((state) => state.userId)
  const userId = rawUserId === 'me' ? (myUserId ?? undefined) : Number(rawUserId)

  const { data: profile, isPending, isError } = useUserProfile(userId)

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
              </div>
            </div>

            {profile.introduce && (
              <p className="text-ink text-sm">{profile.introduce}</p>
            )}
          </div>
        )}
      </div>

      <PageStub
        title="프로필 (나머지)"
        route="/users/:userId"
        apis={[
          'GET /api/users/{user_id}/posts  (그리드)',
          'GET /api/users/{user_id}/followers/count',
          'GET /api/users/{user_id}/following/count',
          'GET /api/github  (기술스택·잔디)',
        ]}
        note="레벨 게이지·업적 배지·잔디 그래프는 '존재 확정, 배치 미정'. 게시글 0건이면 빈 공간."
      />
      <Outlet />
    </>
  )
}
