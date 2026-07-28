import { useMutation } from '@tanstack/react-query'
import { checkEmailAvailability, login, signup } from './api'
import { useAuthStore } from '@/stores/useAuthStore'

export function useLogin() {
  const setAccessToken = useAuthStore((s) => s.setAccessToken)

  return useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setAccessToken(data.access_token)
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
