import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  CreateProfileRequest,
  CreateProfileResponse,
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
