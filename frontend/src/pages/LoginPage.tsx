import PageStub from '@/components/PageStub'

export default function LoginPage() {
  return (
    <PageStub
      title="로그인"
      route="/login"
      apis={['POST /api/auth/login', 'POST /api/auth/social/google']}
      note="소셜은 구글 단독(2026-07-22 확정). 실패 시 401 '이메일 또는 비밀번호가 일치하지 않습니다'."
    />
  )
}
