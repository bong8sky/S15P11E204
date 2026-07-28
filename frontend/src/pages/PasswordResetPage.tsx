import PageStub from '@/components/PageStub'

export default function PasswordResetPage() {
  return (
    <PageStub
      title="비밀번호 찾기"
      route="/password/reset"
      apis={['(API 명세 없음 — 백엔드 작성 필요)']}
      note="이메일 인증(인증번호) → 새 비밀번호 + 확인 → 변경. 한 화면인지 단계로 나눌지는 미정."
    />
  )
}
