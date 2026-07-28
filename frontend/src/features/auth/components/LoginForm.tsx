import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useLogin } from '../hooks'
import type { ApiErrorResponse } from '@/api/types'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()
  const { mutate, isPending } = useLogin()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage('')
    mutate(
      { email, password },
      {
        onSuccess: () => navigate('/'),
        onError: (error) => {
          const message = axios.isAxiosError<ApiErrorResponse>(error)
            ? error.response?.data.message
            : undefined
          setErrorMessage(message ?? '로그인에 실패했습니다.')
        },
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
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      {errorMessage && <p className="text-danger text-sm">{errorMessage}</p>}

      <button
        type="submit"
        disabled={isPending}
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
