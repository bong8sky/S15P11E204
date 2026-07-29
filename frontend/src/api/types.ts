export interface ApiResponse<T> {
  status: 'SUCCESS'
  message: string
  data: T
}

export interface ApiErrorResponse {
  /** ERROR는 비즈니스 예외, FAIL은 @Valid 파라미터 검증 실패(400) — 서버 GlobalExceptionHandler가 나눠 내려준다. */
  status: 'ERROR' | 'FAIL'
  code: string
  message: string
}
