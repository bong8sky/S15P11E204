import PageStub from '@/components/PageStub'

export default function GithubConnectPage() {
  return (
    <PageStub
      title="GitHub 연동"
      route="/settings/github"
      apis={['POST /api/github/connect', 'GET /api/github']}
      note="연동 완료 시 '연동 해제' 버튼으로 바뀐다. 이미 다른 계정에 연동된 GitHub 계정은 불가. 최신 정보는 매일 새벽 3시 배치로 갱신."
    />
  )
}
