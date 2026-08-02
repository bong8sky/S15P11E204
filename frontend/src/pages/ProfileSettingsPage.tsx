import ProfileSettingsForm from '@/features/profile/components/ProfileSettingsForm'

/**
 * 프로필 설정(생성·수정 겸용). 최초 로그인(회원가입 후 로그인, 소셜 신규가입) 온보딩과
 * ProfilePage의 "프로필 수정" 둘 다 이 화면을 쓴다 — 어느 쪽인지는
 * ProfileSettingsForm이 진입 시 닉네임 유무로 구분해서 저장 후 목적지를 정한다
 * (온보딩 → 메인 피드, 수정 → 내 프로필).
 *
 * 관심 태그(기술스택·도메인·직업)는 GET /api/tags 연동이 아직 없어 이번 라운드는 제외.
 */
export default function ProfileSettingsPage() {
  return (
    <div className="mx-auto max-w-md p-8">
      <h1 className="text-ink mb-6 text-xl font-bold">프로필 설정</h1>
      <ProfileSettingsForm />
    </div>
  )
}
