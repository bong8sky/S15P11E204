import PageStub from '@/components/PageStub'

export default function OAuthCallbackPage() {
  return (
    <PageStub
      title="구글 로그인 처리 중"
      route="/oauth/callback/google"
      apis={['POST /api/auth/social/google']}
      note="구글이 redirect로 넘긴 인가 코드를 백엔드에 전달한다. 응답의 is_new가 true면 /settings/profile로, false면 /로 보낸다. 화면은 로딩만 보여준다."
    />
  )
}
