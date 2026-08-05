import { useSearchParams } from 'react-router-dom'
import SearchResultsAll from './SearchResultsAll'
import SearchResultsTab from './SearchResultsTab'
import type { SearchType } from '../types'

/**
 * 검색 결과 화면 — /search?keyword=&type=.
 *
 * 검색 실행·최근 검색어는 SearchBar(드롭다운 오버레이) 몫이고, 여기는 URL에 실린
 * "실행된 검색"을 그리기만 한다. 네이버/X와 같은 구조 — 입력 단계는 오버레이,
 * 결과는 URL이 바뀌는 페이지라 뒤로가기·새로고침·링크 공유가 자연스럽다.
 * (2026-08-02: 디바운스 자동 실행 → 버튼/Enter 실행, 최근 검색어 본문 → 드롭다운 변경)
 */

const TABS: { value: SearchType; label: string }[] = [
  { value: 'ALL', label: '전체' },
  { value: 'POST', label: '게시물' },
  { value: 'USER', label: '사용자' },
  { value: 'TECH_STACK', label: '기술스택' },
]

/** URL의 type 파라미터 해석 — 잘못된 값(직접 입력 등)은 ALL로 간주한다. */
function parseSearchType(raw: string | null): SearchType {
  return TABS.some((tab) => tab.value === raw) ? (raw as SearchType) : 'ALL'
}

export default function SearchView() {
  const [searchParams, setSearchParams] = useSearchParams()
  // 실행된 검색어 — 이 값이 바뀔 때만 API를 부른다.
  const keyword = (searchParams.get('keyword') ?? '').trim()
  const type = parseSearchType(searchParams.get('type'))

  /** 탭 전환 — 같은 검색어를 다른 카테고리로 다시 실행한다. */
  const switchTab = (nextType: SearchType) => {
    const params = new URLSearchParams()
    params.set('keyword', keyword)
    if (nextType !== 'ALL') params.set('type', nextType) // 기본값은 URL을 깨끗하게 생략
    setSearchParams(params)
  }

  /**
   * 결과 클릭 시그널 — 지금은 아무 것도 안 한다. 백엔드가 검색 실행(GET /api/search)
   * 시점에 이미 최근 검색어를 자동 기록하므로(SearchController.search()의 recordSearch
   * 부수효과), 결과를 클릭한 시점엔 더 기록할 게 없다. 예전엔 여기서 존재하지 않는
   * POST /api/search/history를 불러 클릭마다 500이 나고 있었다 — 그 호출을 걷어냈다.
   * onResultClick 자체는 남겨둔다 — 나중에 백엔드가 클릭 신호용 API를 추가하면
   * SearchResultsAll/Tab·ResultRows를 안 건드리고 여기만 다시 채우면 된다.
   */
  const trackClick = () => {}

  return (
    <>
      {/* 검색 입력은 AppLayout 스티키 헤더의 공통 검색바가 담당한다 (시안 이식, 2026-08-05).
          URL 검색어가 바뀌면 헤더 바에도 프리필된다 — 여기는 결과만 그린다. */}
      {/* 시안 SearchPage main — width min(880px, 100%), 패딩 모바일 22/16, 데스크톱 30/28 */}
      <div className="mx-auto w-full max-w-[880px] px-4 pt-[22px] pb-6 md:px-7 md:pt-[30px]">
        {keyword.length < 2 ? (
          // 검색 전(빈 keyword) 또는 URL을 직접 고쳐 1자로 진입한 경우.
          <p className="text-ink-subtle py-16 text-center text-sm">
            두 글자 이상 입력해 검색해보세요.
          </p>
        ) : (
          <>
            {/* 시안 검색 범위 필터 — 좌측 정렬 세그먼트 컨트롤 (가로로 늘리지 않는다).
                활성: accent-100 배경 + accent-700 글자, 탭 사이 1px 구분선, 높이 40px */}
            <div
              role="tablist"
              aria-label="검색 범위"
              className="border-line bg-surface mb-6 inline-flex overflow-hidden rounded-[6px] border"
            >
              {TABS.map(({ value, label }, i) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={type === value}
                  onClick={() => switchTab(value)}
                  className={[
                    'inline-flex min-h-10 items-center px-4 text-[13.5px] transition-colors',
                    i < TABS.length - 1 ? 'border-line border-r' : '',
                    type === value
                      ? 'bg-brand-subtle text-brand-strong font-semibold'
                      : 'text-ink/[.62] hover:bg-surface-muted',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>

            {type === 'ALL' ? (
              <SearchResultsAll
                keyword={keyword}
                onMore={switchTab}
                onResultClick={trackClick}
              />
            ) : (
              <SearchResultsTab
                keyword={keyword}
                type={type}
                onResultClick={trackClick}
              />
            )}
          </>
        )}
      </div>
    </>
  )
}
