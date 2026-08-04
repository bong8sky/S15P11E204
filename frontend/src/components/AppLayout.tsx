import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useLogout } from '@/features/auth/hooks'
import { useStompConnectionStatus } from '@/socket/stompClient'
import { useBadgeStore } from '@/stores/useBadgeStore'
import { formatUnreadCount } from '@/features/chat/format'
import PostComposerModal from '@/features/feed/components/PostComposerModal'

/**
 * 로그인 후 화면들의 공통 셸 — 좌측 사이드바 + 본문.
 *
 * 사이드바는 모든 화면에 존재하므로 DM 뱃지가 여기 붙는다(명세: "사이드바 뱃지 동기화").
 * 값은 stores/useBadgeStore에서 읽는다 — 로그인·연결 시점 REST 스냅샷으로 seed되고,
 * 개인 큐 push로 실시간 증가, 읽음 확인·재연결 때 재동기화된다(main.tsx의 등록 코드와
 * features/chat/hooks.ts의 handleChatRoomUpdateEvent·resyncDmBadge 참고).
 * 알림 뱃지는 알림 백엔드 자체가 없어 아직 자리만 비어있다.
 */

// 검색은 사이드바 메뉴가 아니라 홈 상단 검색 바(features/search/SearchBar)로 진입한다.
const NAV = [
  { to: '/', label: '홈', end: true },
  { to: '/notifications', label: '알림' },
  { to: '/chat', label: 'DM' },
  { to: '/likes', label: '좋아요' },
  { to: '/users/me', label: '프로필' },
]

export default function AppLayout() {
  const [isComposerOpen, setComposerOpen] = useState(false)
  // 로그아웃은 사이드바에 둔다 (계정 설정 화면은 만들지 않기로 확정)
  const { mutate: logout, isPending: isLoggingOut } = useLogout()
  const socketStatus = useStompConnectionStatus()
  const dmUnreadCount = useBadgeStore((state) => state.dmUnreadCount)

  return (
    <div className="min-h-svh md:flex">
      {/* 재연결 5회 실패 — 명세 문구 그대로. */}
      {socketStatus === 'failed' && (
        <div className="bg-danger fixed inset-x-0 top-0 z-50 px-4 py-2 text-center text-sm text-white">
          연결에 실패했습니다. 새로고침 해주세요.
        </div>
      )}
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
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors',
                    isActive
                      ? 'bg-brand-subtle text-brand font-semibold'
                      : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
                  ].join(' ')
                }
              >
                {label}
                {to === '/chat' && dmUnreadCount > 0 && (
                  <span className="bg-brand rounded-full px-1.5 py-0.5 text-xs font-semibold text-white">
                    {formatUnreadCount(dmUnreadCount)}
                  </span>
                )}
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
              onClick={() => logout()}
              disabled={isLoggingOut}
              className="text-ink-subtle hover:text-ink rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors disabled:opacity-50 md:mt-2 md:w-full"
            >
              {isLoggingOut ? '로그아웃 중...' : '로그아웃'}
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
