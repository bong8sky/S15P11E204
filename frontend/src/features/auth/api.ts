import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  LoginRequest,
  LoginResponse,
  SignupRequest,
  SignupResponse,
} from './types'

export async function login(request: LoginRequest) {
  const { data } = await apiClient.post<ApiResponse<LoginResponse>>(
    '/api/auth/login',
    request,
  )
  return data.data
}

export async function signup(request: SignupRequest) {
  const { data } = await apiClient.post<ApiResponse<SignupResponse>>(
    '/api/users/signup',
    request,
  )
  return data.data
}

/**
 * 200이면 사용 가능, 409면 이미 가입된 이메일(axios가 에러로 던짐).
 * 명세에 이 API의 data 필드가 정의돼 있지 않아 상태 코드로만 판단한다.
 */
export async function checkEmailAvailability(email: string) {
  await apiClient.get<ApiResponse<null>>('/api/users/check-email', {
    params: { email },
  })
}
