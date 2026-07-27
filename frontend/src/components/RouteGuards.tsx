import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * 로그인이 필요한 화면을 감싼다. 미인증이면 /login으로 보내되,
 * 원래 가려던 위치를 state.from에 실어 로그인 후 되돌려 보낼 수 있게 한다.
 */
export function ProtectedRoute() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping)
  const location = useLocation()

  // 재발급 시도 중에는 판단을 미룬다 (새로고침 시 로그인 화면 깜빡임 방지)
  if (isBootstrapping) return null

  if (!accessToken) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

/**
 * 로그인/회원가입처럼 이미 로그인한 사용자가 볼 이유가 없는 화면을 감싼다.
 */
export function PublicOnlyRoute() {
  const accessToken = useAuthStore((s) => s.accessToken)
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping)

  if (isBootstrapping) return null
  if (accessToken) return <Navigate to="/" replace />

  return <Outlet />
}
