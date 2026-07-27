import PageStub from '@/components/PageStub'

export default function SignupPage() {
  return (
    <PageStub
      title="회원가입"
      route="/signup"
      apis={['GET /api/users/check-email', 'POST /api/users/signup']}
      note="이메일·이름·비밀번호·비밀번호 확인. 닉네임은 프로필 설정 단계에서 받는다. 가입 성공 시 토큰 발급 없이 /login으로 이동."
    />
  )
}
