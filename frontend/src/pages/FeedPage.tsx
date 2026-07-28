import PageStub from '@/components/PageStub'

/**
 * 메인 피드.
 *
 * 게시글 상세는 명세상 "피드 위 모달 오버레이"다. 구현 시 카드 클릭에서
 *   navigate(`/posts/${postId}`, { state: { background: location } })
 * 로 이동하고, PostDetailPage가 state.background 유무로 모달/단독 페이지를 가른다.
 * URL은 어느 쪽이든 /posts/:postId라서 공유·새로고침·뒤로가기가 그대로 동작한다.
 */
export default function FeedPage() {
  return (
    <PageStub
      title="메인 피드"
      route="/"
      apis={[
        'GET /api/posts?cursor=&size=10',
        'GET /api/chat/rooms/unread-count  (사이드바 뱃지)',
      ]}
      note="카테고리 탭 [전체/프로젝트/카드뉴스]. 팔로잉 0명인 신규 유저는 인기검색어 1~3위 기반으로 채운다."
    />
  )
}
