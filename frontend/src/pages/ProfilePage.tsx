import { Outlet, useParams } from 'react-router-dom'
import PageStub from '@/components/PageStub'

/**
 * 프로필 (정보 + 게시글 3열 그리드).
 *
 * 내 프로필과 타인 프로필이 같은 라우트를 쓴다 — userId가 내 ID면 '프로필 편집',
 * 아니면 '팔로우/언팔로우' 버튼을 노출한다. 사이드바 '프로필'은 /users/me로 보낸다.
 *
 * <Outlet />은 팔로워/팔로잉 목록 모달 자리다. 이 페이지가 마운트된 채로 모달만 얹힌다.
 */
export default function ProfilePage() {
  const { userId } = useParams()

  return (
    <>
      <PageStub
        title={`프로필 (${userId})`}
        route="/users/:userId"
        apis={[
          'GET /api/users/{user_id}',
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
