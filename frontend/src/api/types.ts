export interface ApiResponse<T> {
  status: 'SUCCESS'
  message: string
  data: T
}

export interface ApiErrorResponse {
  status: 'ERROR'
  code: string
  message: string
}
