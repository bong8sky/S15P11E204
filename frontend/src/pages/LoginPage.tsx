import LoginForm from '@/features/auth/components/LoginForm'

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 p-8">
      <h1 className="text-ink text-2xl font-bold tracking-tight">로그인</h1>
      <LoginForm />
    </div>
  )
}
