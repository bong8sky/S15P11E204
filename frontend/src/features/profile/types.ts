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
}

/**
 * POST /api/profiles 요청.
 * 명세상 모든 필드가 선택이지만, 이번 라운드는 닉네임을 프론트에서 필수로 강제한다.
 * profile_image_url·interest_tag_ids는 업로드 API·태그 조회 API가 아직 없어 이번엔 제외.
 */
export interface CreateProfileRequest {
  nickname?: string
  introduce?: string
}

export interface CreateProfileResponse {
  user_id: number
}
