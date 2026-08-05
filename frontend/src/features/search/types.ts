/**
 * 검색 API 타입 — 노션 명세(검색 실행/최근 검색/기록 저장·삭제)를 백엔드 실제 규약으로
 * 변환한 임시 계약 (백엔드 domain/search 미구현 — src/mocks/handlers.ts 목 기준).
 *
 * 노션 명세와 의도적으로 다르게 정의한 지점:
 * - 래퍼·네이밍: `{success:true}` + camelCase → ApiResponse(status/message/data) + snake_case.
 *   CLAUDE.md 규칙 3 + "ERD↔API 교차 검증 보고서" 이슈 D(네이밍 컨벤션 위반) 기준.
 * - users item의 `profileId`(String) → `user_id`(number) + `nickname` — 시스템에 문자열
 *   프로필 ID 개념이 없다 (교차 검증 보고서: 검색 대상은 nickname).
 * - posts item의 `title` → `content` — POSTS 테이블에 title 컬럼이 없어 본문 발췌로 대체.
 * 백엔드가 실제로 구현할 때 팀과 합의해 이 파일·api.ts·목 핸들러를 함께 고친다.
 */

export type SearchType = 'ALL' | 'POST' | 'USER' | 'TECH_STACK'

/** ALL을 뺀 카테고리 탭 — 커서 페이징 대상. */
export type SearchTabType = Exclude<SearchType, 'ALL'>

/** 탭 타입 → 응답 results의 그룹 키. 훅·컴포넌트가 같은 매핑을 쓰도록 한곳에 둔다. */
export const GROUP_KEY_BY_TYPE = {
  USER: 'users',
  POST: 'posts',
  TECH_STACK: 'stacks',
} as const satisfies Record<SearchTabType, string>

export interface SearchUserItem {
  user_id: number
  nickname: string
  profile_image_url: string | null
}

export interface SearchPostItem {
  post_id: number
  /** Markdown 원문 — 화면에서는 toExcerpt로 발췌해 보여준다. */
  content: string
  thumbnail_url: string | null
  author: {
    user_id: number
    nickname: string
  }
}

/** 기술스택 매칭 게시물 — matched_stacks에는 검색어와 매칭된 태그만 담긴다. */
export interface SearchStackItem {
  post_id: number
  content: string
  thumbnail_url: string | null
  matched_stacks: string[]
}

/** type=ALL 응답의 그룹 — 카테고리별 상위 3건 + '더보기' 노출 여부. */
export interface SearchGroup<TItem> {
  items: TItem[]
  has_more: boolean
}

/** 특정 탭 응답의 커서 페이지. 명세상 cursor는 서버가 만든 불투명 문자열이다. */
export interface SearchCursorPage<TItem> {
  items: TItem[]
  next_cursor: string | null
  has_next: boolean
}

export interface SearchAllResponse {
  keyword: string
  type: 'ALL'
  results: {
    users: SearchGroup<SearchUserItem>
    posts: SearchGroup<SearchPostItem>
    stacks: SearchGroup<SearchStackItem>
  }
}

/** 특정 탭 응답 — 요청한 카테고리의 그룹 하나만 담긴다 (GROUP_KEY_BY_TYPE로 꺼낸다). */
export interface SearchTabResponse {
  keyword: string
  type: SearchTabType
  results: {
    users?: SearchCursorPage<SearchUserItem>
    posts?: SearchCursorPage<SearchPostItem>
    stacks?: SearchCursorPage<SearchStackItem>
  }
}

export interface RecentSearch {
  history_id: number
  keyword: string
  /** 검색 당시 카테고리 — 다시 누르면 그 탭으로 복원한다. */
  type: SearchType
  searched_at: string
}

export interface RecentSearchesResponse {
  recent: RecentSearch[]
}

/** 결과 클릭 시 검색어를 기록 최상단으로 갱신하는 신호 (명세: 검색 기록 저장/갱신). */
export interface SaveSearchHistoryRequest {
  keyword: string
  type: SearchType
  clicked_id?: number
}
