/**
 * GET /api/users/{user_id} 의 data.
 *
 * nickname은 ERD상 NOT NULL이지만, 가입 직후에는 아직 값이 없다
 * (UserService.register — 닉네임은 별도 "프로필 생성" 단계에서 설정).
 * 백엔드가 default-property-inclusion: non_null이라 null 필드는 응답에서
 * 아예 빠지므로, 프론트에서는 필드가 없을 수 있다고 보고 optional로 둔다.
 *
 * is_following은 실제로는 이 응답에 없다(be-follow 실제 백엔드로 확인 완료) — 대신
 * GET /api/users/{user_id}/follow(팔로우 상태 단건 조회)로 따로 받는다.
 * FollowButton이 그 조회를 담당한다(components/FollowButton.tsx 참고).
 */
export interface ProfileResponse {
  user_id: number
  email: string | null
  nickname: string | null
  profile_image_url: string | null
  introduce: string | null
}

/**
 * POST /api/profiles 요청.
 * 명세상 모든 필드가 선택이지만, 이번 라운드는 닉네임을 프론트에서 필수로 강제한다.
 * interest_tag_ids는 태그 조회 API가 아직 없어 이번에도 제외.
 * profile_image_url은 문자열 URL만 받는다 — 실제 업로드(POST /api/files)로 먼저
 * 받아온 URL을 여기 담아서 보낸다 (features/profile/components/ProfileSettingsForm 참고).
 */
export interface CreateProfileRequest {
  nickname?: string
  introduce?: string
  profile_image_url?: string
}

export interface CreateProfileResponse {
  user_id: number
}

/**
 * POST/DELETE /api/users/{user_id}/follow 의 data.
 * 팔로우/언팔로우 둘 다 "그 상태로 확정"하는 멱등 토글이라, 현재 상태를 물어보는 게 아니다.
 */
export interface FollowToggleResponse {
  is_following: boolean
  follower_count: number
}

/** GET /api/users/{user_id}/followers/count 의 data. */
export interface FollowerCountResponse {
  follower_count: number
}

/** GET /api/users/{user_id}/following/count 의 data. */
export interface FollowingCountResponse {
  following_count: number
}

/**
 * GET /api/users/{user_id}/followers 또는 /following 목록의 항목 하나.
 * nickname은 ProfileResponse와 같은 이유로 null일 수 있다 — 프로필 설정을 안 마친
 * 계정도 누군가를 팔로우/팔로우당할 수 있어서, 목록에 그런 계정이 섞여 나올 수 있다.
 */
// 주의: 실제 be-follow 브랜치의 FollowUserResponse.java엔 아직 introduce가 없다
// (명세 PRF-004엔 "한줄소개(1줄 말줄임)" 노출이 있음) — 백엔드에 반영 필요, 팀에 전달할 것.
export interface FollowUser {
  user_id: number
  nickname: string | null
  introduce: string | null
  profile_image_url: string | null
  /** 뷰어(로그인 사용자) 기준 팔로우 여부. */
  is_following: boolean
}

/**
 * GET /api/users/{user_id}/followers, /following 의 data.
 * next_cursor는 마지막 항목의 팔로우 시각(epoch ms) — 다음 페이지 요청 시 cursor로 그대로 보낸다.
 */
export interface FollowListResponse {
  content: FollowUser[]
  next_cursor: number | null
  has_next: boolean
}

/**
 * GET /api/users/{user_id}/posts 목록의 항목 하나 (프로필 하단 3열 그리드).
 * 백엔드 실구현(UserPostController, develop 0b2372a) 기준 — 커서(post_id) 페이징,
 * size 기본 15. thumbnail_url은 카드뉴스면 첫 이미지로 폴백돼 내려온다.
 */
export interface ProfilePost {
  post_id: number
  /** 썸네일도 이미지도 없는 글은 키가 생략된다(non_null) — 그리드가 빈 칸 플레이스홀더를 그린다. */
  thumbnail_url?: string | null
  post_type: 'PROJECT' | 'CARD_NEWS'
}

/** 백엔드 공통 CursorResponse<T> — 배열 키는 items. 마지막 페이지면 next_cursor 키가 생략된다(non_null). */
export interface ProfilePostListResponse {
  items: ProfilePost[]
  next_cursor?: number | null
  has_next: boolean
}

/**
 * GET /api/github 의 data — 실제 API 명세 기준.
 * 이 API만 응답 필드가 camelCase다(프로젝트 관례는 snake_case). 임의로 변환하지 않고
 * 스펙 그대로 받는다(CLAUDE.md 규칙: 임의 camelCase 변환 레이어 금지).
 *
 * 주의: 실제 스펙의 GET /api/github는 URL에 user_id가 없다 — JWT로 "나"만 조회하는
 * API라 다른 사람의 GitHub 정보는 이 API로 가져올 방법이 없다. 그런데 프로필 화면은
 * 다른 사람 프로필에서도 이 정보를 상시 노출해야 해서, 공개 조회용 엔드포인트가
 * 스펙에 빠져 있다 — 백엔드팀에 보고 필요. 그 전까지 프론트는
 * GET /api/users/{user_id}/github 로 임시 대체한다(features/profile/api.ts 참고).
 *
 * contributions(날짜별 커밋 수·잔디 그리드용)도 스펙 응답에 없는 필드다.
 * 실제 일별 활동 데이터가 없어 프론트가 임시로 채워 넣은 것 — 백엔드가 관련 데이터를
 * 내려주기 시작하면 이 필드를 실제 계약으로 교체해야 한다.
 */
export interface GithubTechStack {
  name: string
  percentage: number
}

export interface GithubContributionDay {
  date: string
  count: number
}

export interface UserGithubResponse {
  githubLogin: string
  lastSyncedAt: string
  developerType: string
  activitySummary: string
  techStacks: GithubTechStack[]
  /** 스펙에 없는 프론트 임시 필드 — 위 설명 참고. */
  contributions: GithubContributionDay[]
}
