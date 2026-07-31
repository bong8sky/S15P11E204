import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLogin } from '../hooks'
import GoogleLoginButton from './GoogleLoginButton'
import { getErrorMessage } from '@/api/errors'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { mutate, isPending } = useLogin()

  // 가드가 쫓아내면서 붙여둔 쪽지. 로그인 후 원래 가려던 곳으로 돌려보낸다.
  // (RouteGuards의 <Navigate ... state={{ from: location }} />)
  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/'

  const canSubmit = email.length > 0 && password.length > 0

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage('')
    // 로그인 API를 부르기 *전에* 목적지를 state에 심어둔다. PublicOnlyRoute가
    // signIn() 직후 이 state(redirectTo)를 보고 이동을 처리하므로, 여기서
    // onSuccess에 navigate를 따로 두지 않는다 — 직접 부르면 PublicOnlyRoute의
    // 반사적 '/' 이동과 경합해서 원래 가려던 곳(from) 대신 '/'로 튕길 수 있다.
    // replace: true라 히스토리에 /login이 남지 않는 건 기존과 동일하다.
    navigate(location.pathname, { replace: true, state: { redirectTo: from } })
    // 닉네임 유무를 보고 /settings/profile로 보낼지 판단하는 로직은 useLogin
    // 훅의 onSuccess로 옮겼다 (여기 넘기는 콜백은 컴포넌트 언마운트 타이밍 때문에
    // 실행이 안 되는 문제가 있었다 — features/auth/hooks.ts 주석 참고).
    mutate(
      { email, password },
      {
        onError: (error) =>
          setErrorMessage(getErrorMessage(error, '로그인에 실패했습니다.')),
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-ink-muted text-sm font-medium">
          이메일:
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-ink-muted text-sm font-medium">
          비밀번호:
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      {errorMessage && <p className="text-danger text-sm">{errorMessage}</p>}

      <button
        type="submit"
        disabled={!canSubmit || isPending}
        className="bg-brand hover:bg-brand-hover rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
      >
        {isPending ? '로그인 중...' : '로그인'}
      </button>

      <div className="border-line flex items-center gap-3 text-xs before:h-px before:flex-1 before:bg-current after:h-px after:flex-1 after:bg-current">
        <span className="text-ink-subtle">또는</span>
      </div>

      <GoogleLoginButton />

      <Link
        to="/signup"
        className="text-ink-subtle hover:text-ink text-center text-sm"
      >
        회원가입
      </Link>
    </form>
  )
}

export default LoginForm
