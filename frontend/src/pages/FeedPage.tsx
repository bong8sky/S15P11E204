import { Outlet } from 'react-router-dom'
import FeedList from '@/features/feed/components/FeedList'
import SearchBar from '@/features/search/components/SearchBar'

/**
 * 메인 피드 — 조립만 (구현은 features/feed/FeedList + 상단 검색 진입 바).
 *
 * <Outlet />은 게시글 상세 모달(/posts/:postId) 자리다. 피드가 마운트된 채로(스크롤 유지)
 * 모달만 얹히고, 뒤로가기로 닫힌다 — FollowListModal과 같은 자식 라우트 패턴.
 *
 * 사이드바 DM 뱃지(GET /api/chat/rooms/unread-count)는 백엔드 chat 도메인과 함께 추후 구현.
 */
export default function FeedPage() {
  return (
    <>
      <SearchBar />
      <FeedList />
      <Outlet />
    </>
  )
}
