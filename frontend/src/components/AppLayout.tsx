import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'
import PostComposerModal from '@/features/feed/components/PostComposerModal'

/**
 * 로그인 후 화면들의 공통 셸 — 좌측 사이드바 + 본문.
 *
 * 사이드바는 모든 화면에 존재하므로 DM·알림 뱃지가 여기 붙는다(명세: "사이드바 뱃지 동기화").
 * 뱃지 값은 전역 WebSocket 개인 큐 push로 갱신되므로 stores/useBadgeStore에서 읽게 될 자리.
 *
 * 지금은 라우팅이 실제로 도는지 확인하기 위한 뼈대다. 디자인 시안 확정 후 채운다.
 */

const NAV = [
  { to: '/', label: '홈', end: true },
  { to: '/search', label: '검색' },
  { to: '/notifications', label: '알림' },
  { to: '/chat', label: 'DM' },
  { to: '/users/me', label: '프로필' },
]

export default function AppLayout() {
  const navigate = useNavigate()
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const [isComposerOpen, setComposerOpen] = useState(false)

  // 로그아웃은 사이드바에 둔다 (계정 설정 화면은 만들지 않기로 확정)
  const handleLogout = () => {
    // TODO: POST /api/auth/logout — Refresh Token 무효화 + 쿠키 삭제 후 호출
    clearAuth()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-svh md:flex">
      <aside className="border-line bg-surface md:h-svh md:w-60 md:shrink-0 md:border-r border-b md:sticky md:top-0">
        <div className="flex h-full flex-col gap-1 p-4">
          <div className="text-brand mb-4 px-3 text-lg font-bold tracking-tight">
            Hello World
          </div>

          <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  [
                    'rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors',
                    isActive
                      ? 'bg-brand-subtle text-brand font-semibold'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
                  ].join(' ')
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-3 flex gap-2 md:mt-auto md:flex-col md:gap-0">
            {/* 게시물 작성은 URL 없이 모달로 연다 (작성 중 내용이 뒤로가기로 날아가지 않게) */}
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="bg-brand hover:bg-brand-hover flex-1 rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap text-white transition-colors"
            >
              게시물 작성
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="text-ink-subtle hover:text-ink rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors md:mt-2 md:w-full"
            >
              로그아웃
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <Outlet />
      </main>

      {isComposerOpen && <PostComposerModal onClose={() => setComposerOpen(false)} />}
    </div>
  )
}
