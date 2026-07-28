import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useCheckEmailAvailability, useSignup } from '../hooks'
import type { ApiErrorResponse } from '@/api/types'

const MIN_PASSWORD_LENGTH = 8

type EmailCheckResult = 'idle' | 'available' | 'duplicate'

function SignupForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [emailCheckResult, setEmailCheckResult] =
    useState<EmailCheckResult>('idle')
  const navigate = useNavigate()
  const { mutate, isPending } = useSignup()
  const { mutate: checkEmail, isPending: isCheckingEmail } =
    useCheckEmailAvailability()

  const isPasswordTooShort =
    password.length > 0 && password.length < MIN_PASSWORD_LENGTH
  const isPasswordMismatch =
    passwordConfirm.length > 0 && password !== passwordConfirm
  const canSubmit =
    email.length > 0 &&
    password.length >= MIN_PASSWORD_LENGTH &&
    password === passwordConfirm

  function handleCheckEmail() {
    checkEmail(email, {
      onSuccess: () => setEmailCheckResult('available'),
      onError: (error) => {
        if (axios.isAxiosError(error) && error.response?.status === 409) {
          setEmailCheckResult('duplicate')
        } else {
          setEmailCheckResult('idle')
          setErrorMessage('이메일 중복 확인에 실패했습니다.')
        }
      },
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage('')
    mutate(
      { email, password },
      {
        onSuccess: () => navigate('/login'),
        onError: (error) => {
          const message = axios.isAxiosError<ApiErrorResponse>(error)
            ? error.response?.data.message
            : undefined
          setErrorMessage(message ?? '회원가입에 실패했습니다.')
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
        <div className="flex gap-2">
          <input
            id="email"
            type="email"
            placeholder="example@email.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setEmailCheckResult('idle')
            }}
            className="border-line flex-1 rounded-lg border px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleCheckEmail}
            disabled={email.length === 0 || isCheckingEmail}
            className="border-line hover:bg-surface-muted shrink-0 rounded-lg border px-3 py-2 text-sm whitespace-nowrap disabled:opacity-50"
          >
            {isCheckingEmail ? '확인 중...' : '중복 확인'}
          </button>
        </div>
        {emailCheckResult === 'available' && (
          <p className="text-success text-sm">사용 가능한 이메일입니다.</p>
        )}
        {emailCheckResult === 'duplicate' && (
          <p className="text-danger text-sm">이미 가입된 이메일입니다.</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="password"
          className="text-ink-muted text-sm font-medium"
        >
          비밀번호:
        </label>
        <input
          id="password"
          type="password"
          placeholder="8자 이상 입력해주세요"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
        {isPasswordTooShort && (
          <p className="text-danger text-sm">
            비밀번호는 {MIN_PASSWORD_LENGTH}자 이상이어야 합니다.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="passwordConfirm"
          className="text-ink-muted text-sm font-medium"
        >
          비밀번호 확인:
        </label>
        <input
          id="passwordConfirm"
          type="password"
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
        {isPasswordMismatch && (
          <p className="text-danger text-sm">비밀번호가 일치하지 않습니다.</p>
        )}
      </div>

      {errorMessage && <p className="text-danger text-sm">{errorMessage}</p>}

      <button
        type="submit"
        disabled={!canSubmit || isPending}
        className="bg-brand hover:bg-brand-hover rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
      >
        {isPending ? '가입 중...' : '회원가입'}
      </button>

      <Link
        to="/login"
        className="text-ink-subtle hover:text-ink text-center text-sm"
      >
        이미 계정이 있으신가요? 로그인
      </Link>
    </form>
  )
}

export default SignupForm
