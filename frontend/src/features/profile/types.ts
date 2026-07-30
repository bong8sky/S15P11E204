/**
 * GET /api/users/{user_id} 의 data.
 *
 * nickname은 ERD상 NOT NULL이지만, 가입 직후에는 아직 값이 없다
 * (UserService.register — 닉네임은 별도 "프로필 생성" 단계에서 설정).
 * 백엔드가 default-property-inclusion: non_null이라 null 필드는 응답에서
 * 아예 빠지므로, 프론트에서는 필드가 없을 수 있다고 보고 optional로 둔다.
 */
export interface ProfileResponse {
  user_id: number
  email: string | null
  nickname: string | null
  profile_image_url: string | null
  introduce: string | null
  /** 뷰어(로그인 사용자) 기준 팔로우 여부. 본인 프로필 조회 시엔 서버가 아예 안 내려준다. */
  is_following: boolean | null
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
