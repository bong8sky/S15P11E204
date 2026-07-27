import { useLocation, useParams } from 'react-router-dom'
import PageStub from '@/components/PageStub'

/**
 * 게시글 상세 (좌: 라이브 데모 / 우: 작성자·본문·댓글).
 *
 * 진입 경로가 둘이라 렌더링이 갈린다:
 *  - 피드에서 클릭  → location.state.background 있음 → 피드 위 모달 오버레이
 *  - 직접 진입/공유/프로필에서 이동 → background 없음 → 단독 페이지
 *
 * 지금은 단독 페이지만 그린다. 모달 분기는 피드 구현과 함께 붙인다.
 */
export default function PostDetailPage() {
  const { postId } = useParams()
  const location = useLocation()
  const isOverlay = Boolean((location.state as { background?: unknown } | null)?.background)

  return (
    <PageStub
      title={`게시글 상세 #${postId}`}
      route="/posts/:postId"
      apis={[
        'GET /api/posts/{post_id}',
        'GET /api/posts/{post_id}/comments?cursor=&size=10  (병렬 호출)',
        'POST /api/posts/{post_id}/like',
        'POST /api/posts/ai-summary  (AI 요약 버튼)',
      ]}
      note={
        isOverlay
          ? '모달 오버레이로 진입 (피드가 뒤에 남아야 함 — 미구현)'
          : '단독 페이지로 진입. AI 요약은 이 화면 우측 하단 버튼(2026-07-27 확정).'
      }
    />
  )
}
