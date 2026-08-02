import FeedList from '@/features/feed/components/FeedList'
import SearchBar from '@/features/search/components/SearchBar'

/**
 * 메인 피드 — 조립만 (구현은 features/feed/FeedList + 상단 검색 진입 바).
 *
 * 카드 클릭 시 state.background를 실어 /posts/:postId로 이동하고, PostDetailPage가
 * background 유무로 모달 오버레이/단독 페이지를 가른다. URL은 어느 쪽이든
 * /posts/:postId라서 공유·새로고침·뒤로가기가 그대로 동작한다.
 *
 * 사이드바 DM 뱃지(GET /api/chat/rooms/unread-count)는 백엔드 chat 도메인과 함께 추후 구현.
 */
export default function FeedPage() {
  return (
    <>
      <SearchBar />
      <FeedList />
    </>
  )
}
