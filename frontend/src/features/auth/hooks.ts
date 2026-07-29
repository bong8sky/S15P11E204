import { useMutation } from '@tanstack/react-query'
import { checkEmailAvailability, login, signup } from './api'
import { useAuthStore } from '@/stores/useAuthStore'

export function useLogin() {
  const signIn = useAuthStore((s) => s.signIn)

  return useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      signIn(data.access_token, data.user.user_id)
    },
  })
}

export function useSignup() {
  return useMutation({
    mutationFn: signup,
  })
}

export function useCheckEmailAvailability() {
  return useMutation({
    mutationFn: checkEmailAvailability,
  })
}
