import PageStub from '@/components/PageStub'

export default function ChatListPage() {
  return (
    <PageStub
      title="대화 목록"
      route="/chat"
      apis={[
        'GET /api/chat/rooms  (화면 진입 시 1회 스냅샷)',
        'STOMP SUBSCRIBE /user/queue/chat-updates  (이후 실시간 갱신)',
      ]}
      note="20개씩 무한 스크롤 + 로딩 스켈레톤 — 프로젝트에서 유일하게 스켈레톤이 정의된 화면. 뱃지 99 초과는 '99+'로 프론트에서 처리."
    />
  )
}
