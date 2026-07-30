import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  CreateProfileRequest,
  CreateProfileResponse,
  FollowerCountResponse,
  FollowingCountResponse,
  FollowListResponse,
  FollowToggleResponse,
  ProfileResponse,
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
