import axios from 'axios'
import { apiClient } from '@/api/client'
import type { ApiErrorResponse, ApiResponse } from '@/api/types'
import type {
  CreateProfileRequest,
  CreateProfileResponse,
  FollowerCountResponse,
  FollowingCountResponse,
  FollowListResponse,
  FollowToggleResponse,
  ProfilePostListResponse,
  ProfileResponse,
  UserGithubResponse,
} from './types'

export async function getUserProfile(userId: number) {
  const { data } = await apiClient.get<ApiResponse<ProfileResponse>>(
    `/api/users/${userId}`,
  )
  return data.data
}

export async function createProfile(request: CreateProfileRequest) {
  const { data } = await apiClient.post<ApiResponse<CreateProfileResponse>>(
    '/api/profiles',
    request,
  )
  return data.data
}

export async function followUser(userId: number) {
  const { data } = await apiClient.post<ApiResponse<FollowToggleResponse>>(
    `/api/users/${userId}/follow`,
  )
  return data.data
}

export async function unfollowUser(userId: number) {
  const { data } = await apiClient.delete<ApiResponse<FollowToggleResponse>>(
    `/api/users/${userId}/follow`,
  )
  return data.data
}

/** 팔로우 상태 단건 조회 — 프로필 페이지의 FollowButton 초기 상태용. */
export async function getFollowStatus(userId: number) {
  const { data } = await apiClient.get<ApiResponse<FollowToggleResponse>>(
    `/api/users/${userId}/follow`,
  )
  return data.data
}

export async function getFollowerCount(userId: number) {
  const { data } = await apiClient.get<ApiResponse<FollowerCountResponse>>(
    `/api/users/${userId}/followers/count`,
  )
  return data.data.follower_count
}

export async function getFollowingCount(userId: number) {
  const { data } = await apiClient.get<ApiResponse<FollowingCountResponse>>(
    `/api/users/${userId}/following/count`,
  )
  return data.data.following_count
}

export async function getFollowingList(userId: number, cursor?: number) {
  const { data } = await apiClient.get<ApiResponse<FollowListResponse>>(
    `/api/users/${userId}/following`,
    { params: { cursor, size: 20 } },
  )
  return data.data
}

export async function getFollowerList(userId: number, cursor?: number) {
  const { data } = await apiClient.get<ApiResponse<FollowListResponse>>(
    `/api/users/${userId}/followers`,
    { params: { cursor, size: 20 } },
  )
  return data.data
}

/** 프로필 게시글 그리드 — 커서(post_id 내림차순) 페이지네이션. */
export async function getUserPosts(
  userId: number,
  params: { cursor?: number; size: number },
) {
  const { data } = await apiClient.get<ApiResponse<ProfilePostListResponse>>(
    `/api/users/${userId}/posts`,
    { params },
  )
  return data.data
}

/**
 * userId의 GitHub 미연동(404 GITHUB_NOT_CONNECTED)이면 에러로 던지지 않고 null을
 * 돌려준다 — 프로필 화면에서는 "연동 안 함"이 오류가 아니라 정상적인 상태라서다.
 */
export async function getUserGithub(userId: number) {
  try {
    const { data } = await apiClient.get<ApiResponse<UserGithubResponse>>(
      `/api/users/${userId}/github`,
    )
    return data.data
  } catch (error) {
    if (
      axios.isAxiosError<ApiErrorResponse>(error) &&
      error.response?.data?.code === 'GITHUB_NOT_CONNECTED'
    ) {
      return null
    }
    throw error
  }
}
