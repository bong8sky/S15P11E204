import ProfileSettingsForm from '@/features/profile/components/ProfileSettingsForm'

/**
 * 프로필 설정. 회원가입 직후 온보딩으로 이 화면에 온다 (SignupForm 참고).
 *
 * 지금은 닉네임(필수)·한줄소개까지만 구현. 프로필 이미지·관심 태그는
 * 업로드 API·GET /api/tags가 아직 없어 이번 라운드는 제외했다.
 * 프로필 수정(기존 값 불러와서 편집)도 아직 없음 — 최초 생성만.
 */
export default function ProfileSettingsPage() {
  return (
    <div className="mx-auto max-w-md p-8">
      <h1 className="text-ink mb-6 text-xl font-bold">프로필 설정</h1>
      <ProfileSettingsForm />
    </div>
  )
}
