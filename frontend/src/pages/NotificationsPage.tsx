import PageStub from '@/components/PageStub'

export default function NotificationsPage() {
  return (
    <PageStub
      title="알림"
      route="/notifications"
      apis={['(API 명세 없음 — 백엔드 작성 필요)']}
      note="좋아요·댓글·팔로우 3종. 안 읽은 알림은 배경색 구분, '모두 읽음' 버튼. 실시간 수신은 개인 큐 push → 토스트. NOTIFICATIONS 테이블은 있으나 API 명세가 통째로 없다."
    />
  )
}
