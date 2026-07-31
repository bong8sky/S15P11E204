import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { checkEmailAvailability, login, signup } from './api'
import { useAuthStore } from '@/stores/useAuthStore'
import { getUserProfile } from '@/features/profile/api'

export function useLogin() {
  const signIn = useAuthStore((s) => s.signIn)
  const navigate = useNavigate()

  return useMutation({
    mutationFn: login,
    // 닉네임 없는 계정(가입만 하고 프로필 설정을 안 마친 상태)이면 온보딩으로 보낸다.
    //
    // 이 로직을 LoginForm이 mutate()에 넘기는 콜백에 두면 안 된다 — signIn()이
    // 실행되자마자 PublicOnlyRoute가 accessToken 변화를 보고 LoginForm을 그 자리에서
    // 언마운트시켜버리는데, mutate()에 넘긴 콜백은 그 컴포넌트(정확히는 그 컴포넌트가
    // 만든 mutation observer)가 살아있어야 호출된다. 언마운트가 그보다 먼저 일어나서
    // 콜백 자체가 아예 실행되지 않는 걸 실제로 확인했다. 훅에 등록한 이 onSuccess는
    // observer 생사와 무관하게 항상 실행되므로 여기서 처리한다.
    onSuccess: async (data) => {
      signIn(data.access_token)
      try {
        const profile = await getUserProfile(data.user.user_id)
        if (!profile.nickname) {
          navigate('/settings/profile', { replace: true })
        }
      } catch {
        // 프로필 조회 실패해도 로그인 자체는 됐으니 기존 목적지(from)에 둔다.
      }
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
