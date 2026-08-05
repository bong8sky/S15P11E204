import SignupForm from '@/features/auth/components/SignupForm'

export default function SignupPage() {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 p-8">
      <h1 className="text-ink text-2xl font-bold tracking-[-0.02em]">회원가입</h1>
      <SignupForm />
    </div>
  )
}
