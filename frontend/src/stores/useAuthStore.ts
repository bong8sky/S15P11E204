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
   * 초기값이 true다 — main.tsx가 bootstrapAuth()로 재발급을 1회 시도하고,
   * 성공/실패와 무관하게 finishBootstrap()을 부른다. 그전까지 가드는 아무것도 그리지 않는다.
   */
  isBootstrapping: boolean
  /**
   * 로그인한 내 user_id. 사이드바의 /users/me를 실제 ID로 해석할 때 쓴다.
   *
   * **식별자만** 둔다. 닉네임·프로필 이미지처럼 서버가 정본인 데이터는 여기 복사하지 않고
   * TanStack Query로 가져온다 (CLAUDE.md 규칙 4).
   *
   * 재발급 응답에는 user가 없으므로(로그인 시에만 내려옴) setAccessToken은 이 값을 건드리지 않는다.
   */
  userId: number | null

  /** 로그인 성공. 토큰과 내 식별자를 한 번에 넣는다. */
  signIn: (token: string, userId: number) => void
  /** 재발급 성공. 토큰만 갈아끼우고 userId는 유지한다. */
  setAccessToken: (token: string) => void
  clearAuth: () => void
  finishBootstrap: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  isBootstrapping: true,
  userId: null,

  signIn: (token, userId) => set({ accessToken: token, userId }),
  setAccessToken: (token) => set({ accessToken: token }),
  clearAuth: () => set({ accessToken: null, userId: null }),
  finishBootstrap: () => set({ isBootstrapping: false }),
}))
