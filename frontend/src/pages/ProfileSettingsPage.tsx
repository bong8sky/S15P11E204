import PageStub from '@/components/PageStub'

/**
 * 프로필 설정 = 프로필 수정. 같은 폼이고 진입 시 기존 값 유무로 갈린다.
 * 소셜 신규 가입자는 로그인 직후 이 화면으로 온다(온보딩).
 */
export default function ProfileSettingsPage() {
  return (
    <PageStub
      title="프로필 설정"
      route="/settings/profile"
      apis={[
        'POST /api/profile  (최초 생성)',
        'PUT /api/profile  (수정)',
        'GET /api/users/check-nickname  (명세 없음 — 백엔드 작성 필요)',
      ]}
      note="닉네임·한줄소개·직업·관심 기술스택·관심 도메인 셀렉트 + 프로필 이미지. 관심사 선택은 별도 화면이 아니라 이 화면에 포함된다. 작성 내용이 없어도 완료 가능."
    />
  )
}
