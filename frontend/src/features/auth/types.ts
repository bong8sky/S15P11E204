export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
}

export interface SignupRequest {
  email: string
  password: string
}

export interface SignupResponse {
  user_id: number
  email: string
}
