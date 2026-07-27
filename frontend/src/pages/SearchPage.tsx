import PageStub from '@/components/PageStub'

/**
 * 검색 결과.
 *
 * 미결: 기능명세서는 "결과 페이지로 이동" + 탭 2종(사용자/게시글),
 *       시퀀스·API는 "검색 모달(오버레이)" + 탭 4종(ALL/USER/POST/TECH_STACK).
 *       모달로 확정되면 이 라우트는 사라지고 AppLayout 위 오버레이로 옮긴다.
 */
export default function SearchPage() {
  return (
    <PageStub
      title="검색 결과"
      route="/search"
      apis={[
        'GET /api/search?keyword=&type=&cursor=&limit=20',
        'GET /api/search/recent',
        'POST /api/search/history',
      ]}
      note="입력 디바운스 300ms. 결과 0건은 에러가 아니라 빈 배열 + '검색 결과가 없어요'."
    />
  )
}
