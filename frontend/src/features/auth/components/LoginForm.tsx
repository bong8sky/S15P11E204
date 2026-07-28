import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLogin } from '../hooks'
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
    mutate(
      { email, password },
      {
        // replace: true — 히스토리에 /login을 남기지 않는다. 남기면 뒤로가기 시
        // PublicOnlyRoute가 즉시 되돌려 보내 "뒤로가기가 안 먹는" 것처럼 보인다.
        onSuccess: () => navigate(from, { replace: true }),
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
