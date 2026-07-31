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
      className="border-line hover:bg-surface-muted rounded-lg border px-3 py-2 text-sm font-semibold transition-colors"
    >
      구글로 계속하기
    </button>
  )
}

export default GoogleLoginButton
