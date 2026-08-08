import type { ReactNode } from 'react'
import { useState } from 'react'

import { useAuthStore } from '@/stores/useAuthStore'
import HeroLanding from './HeroLanding'
import './hero-landing.css'

const LANDING_SESSION_KEY = 'hw:landing-complete'
// TODO(랜딩 QA 종료 전): 최종 커밋 정책을 확인하고 false로 바꾸거나 이 플래그를 제거한다.
// 지금은 로컬 개발에서 새로고침할 때마다 랜딩을 다시 확인할 수 있게 세션 완료 기록을 무시한다.
const ALWAYS_SHOW_LANDING_IN_DEV = true

function isLandingQaMode() {
  return import.meta.env.DEV && ALWAYS_SHOW_LANDING_IN_DEV
}

function wasLandingCompleted() {
  if (isLandingQaMode()) return false
  try {
    return sessionStorage.getItem(LANDING_SESSION_KEY) === 'true'
  } catch {
    return false
  }
}

interface LandingGateProps {
  children: ReactNode
}

/**
 * 메인 주소(`/`)로 들어온 비로그인 사용자에게만 이벤트 랜딩을 먼저 보여준다.
 * 인증 복구가 끝나기 전에는 판정을 미뤄, 로그인 사용자가 새로고침할 때 랜딩이
 * 한 프레임이라도 번쩍이는 일을 막는다.
 */
export default function LandingGate({ children }: LandingGateProps) {
  const accessToken = useAuthStore((state) => state.accessToken)
  const isBootstrapping = useAuthStore((state) => state.isBootstrapping)
  const [isCompleted, setIsCompleted] = useState(wasLandingCompleted)
  const isMainEntry = window.location.pathname === '/'

  function completeLanding() {
    if (!isLandingQaMode()) {
      try {
        sessionStorage.setItem(LANDING_SESSION_KEY, 'true')
      } catch {
        // 스토리지가 막힌 환경에서도 현재 진입에서는 정상적으로 랜딩을 닫는다.
      }
    }
    setIsCompleted(true)
  }

  if (isMainEntry && isBootstrapping) {
    return (
      <div className="hero-landing__auth-wait" role="status" aria-label="로그인 상태 확인 중">
        <span>hello, world</span>
      </div>
    )
  }

  if (isMainEntry && !accessToken && !isCompleted) {
    return <HeroLanding onComplete={completeLanding} />
  }

  return children
}
