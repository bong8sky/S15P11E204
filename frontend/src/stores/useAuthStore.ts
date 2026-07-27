import { create } from 'zustand'

/**
 * 인증 상태 스토어.
 *
 * Access Token은 **메모리에만** 둔다 (CLAUDE.md 절대 규칙 1).
 * localStorage/sessionStorage에 저장하지 않는다 — XSS로 그대로 털리기 때문.
 * 새로고침으로 토큰이 날아가는 문제는 Refresh Token(HttpOnly 쿠키) 재발급으로 푼다.
 *
 * getState()로 React 밖(axios 인터셉터, STOMP 클라이언트)에서도 읽고 쓸 수 있다.
 */
interface AuthState {
  /** Access Token. null이면 미인증 상태로 본다. */
  accessToken: string | null
  /**
   * 앱 부팅 시 silent refresh(재발급 시도)가 진행 중인지.
   *
   * 새로고침하면 메모리 토큰이 없어 잠깐 미인증 상태가 된다. 이때 바로 /login으로 보내면
   * 재발급이 성공해도 이미 튕긴 뒤라 로그인 화면이 깜빡인다. 그래서 부팅 중에는 판단을 보류한다.
   *
   * TODO: api/client.ts에 재발급이 붙으면 초기값을 true로 바꾸고,
   *       앱 시작 시 재발급 1회 시도 → 성공/실패 관계없이 finishBootstrap() 호출.
   *       (재발급 엔드포인트 URL이 아직 API 명세에 없어 지금은 false로 둔다)
   */
  isBootstrapping: boolean

  setAccessToken: (token: string) => void
  clearAuth: () => void
  finishBootstrap: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: 'dev',
  isBootstrapping: false,

  setAccessToken: (token) => set({ accessToken: token }),
  clearAuth: () => set({ accessToken: null }),
  finishBootstrap: () => set({ isBootstrapping: false }),
}))
