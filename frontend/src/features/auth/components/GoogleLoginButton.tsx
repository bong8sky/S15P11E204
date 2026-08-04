import { useLocation } from 'react-router-dom'

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth'
const REDIRECT_PATH = '/oauth/callback/google'

export const OAUTH_NONCE_KEY = 'oauth:google:nonce'
export const OAUTH_FROM_KEY = 'oauth:google:from'

/**
 * 구글 로그인 버튼. 클릭 시 구글 동의 화면으로 브라우저를 통째로 이동시킨다(SPA 네비게이션 아님).
 *
 * state 파라미터는 CSRF 방지용 랜덤값이다 — 여기서 만들어 sessionStorage에 남겨두고,
 * 콜백(OAuthCallbackPage)에서 구글이 그대로 돌려준 state와 대조한다. 로그인 성공 후
 * 돌아갈 위치(from)도 이 라운드트립 동안 sessionStorage에 잠깐 들고 있는다 — 구글로
 * 갔다 오는 전체 페이지 이동이라 React Router의 location.state로는 못 들고 다닌다.
 */
function GoogleLoginButton() {
  const location = useLocation()

  function handleClick() {
    const from =
      (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/'
    const nonce = crypto.randomUUID()
    sessionStorage.setItem(OAUTH_NONCE_KEY, nonce)
    sessionStorage.setItem(OAUTH_FROM_KEY, from)

    const params = new URLSearchParams({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      redirect_uri: `${window.location.origin}${REDIRECT_PATH}`,
      response_type: 'code',
      scope: 'openid email profile',
      state: nonce,
    })
    window.location.href = `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="border-line hover:bg-surface-muted flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg border px-3 py-2 text-[14.5px] font-semibold transition-colors"
    >
      <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden>
        <path
          fill="#4285F4"
          d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"
        />
        <path
          fill="#34A853"
          d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"
        />
        <path
          fill="#FBBC05"
          d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z"
        />
        <path
          fill="#EA4335"
          d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"
        />
      </svg>
      Google로 계속하기
    </button>
  )
}

export default GoogleLoginButton
