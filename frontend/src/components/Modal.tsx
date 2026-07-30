import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/**
 * 공통 모달 셸 — 백드롭·ESC 닫기·dialog 접근성·포커스 관리를 한곳에서 책임진다.
 * PostComposerModal·FollowListModal 두 사용처가 생겨 승격했다 (CLAUDE.md 배치 규칙).
 *
 * - 닫기 판정은 click이 아니라 mousedown 기준 — click은 mousedown·mouseup의 공통
 *   조상에서 발화하므로, 모달 안 텍스트를 드래그하다 밖에서 놓으면 백드롭 click으로
 *   판정되어 작성 내용이 날아간다.
 * - ESC는 IME 조합 중이면 무시한다 — 한글 조합 취소가 모달 닫기로 번지지 않게.
 * - 열리면 패널로 포커스 이동, Tab은 패널 안에서 순환, 닫히면 열었던 요소로 복원.
 */

const FOCUSABLE_SELECTOR =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  onClose,
  label,
  className = '',
  children,
}: {
  /** 닫기 요청 (ESC·백드롭). 확인 대화상자 등 닫을지 말지는 호출 쪽이 결정한다. */
  onClose: () => void
  /** 스크린리더가 읽는 대화상자 이름. */
  label: string
  /** 패널에 더할 클래스 — 폭·높이 지정용 (예: 'max-w-lg'). */
  className?: string
  children: ReactNode
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  // 리스너를 매번 다시 달지 않도록 onClose는 ref로 참조한다.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // 열릴 때 패널로 포커스를 옮기고, 닫히면 열었던 요소로 되돌린다.
  useEffect(() => {
    const opener = document.activeElement
    panelRef.current?.focus()
    return () => {
      if (opener instanceof HTMLElement) opener.focus()
    }
  }, [])

  // 모달이 떠 있는 동안 뒤 화면(body) 스크롤을 잠근다 — 모달 안만 스크롤되게.
  // 스크롤바가 사라지며 본문이 옆으로 밀리는 것은 그 폭만큼 padding으로 보정한다.
  useEffect(() => {
    const { style } = document.body
    const prevOverflow = style.overflow
    const prevPaddingRight = style.paddingRight
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
    style.overflow = 'hidden'
    if (scrollbarWidth > 0) style.paddingRight = `${scrollbarWidth}px`
    return () => {
      style.overflow = prevOverflow
      style.paddingRight = prevPaddingRight
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // IME 조합을 취소하는 ESC가 window까지 버블되는 브라우저 대응 (keyCode 229 포함).
        if (e.isComposing || e.keyCode === 229) return
        onCloseRef.current()
        return
      }
      // 포커스 트랩: Tab이 모달 밖(뒤 화면)으로 나가지 않게 패널 안에서 순환시킨다.
      if (e.key === 'Tab') {
        const panel = panelRef.current
        if (!panel) return
        const focusables = Array.from(
          panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        )
        if (focusables.length === 0) {
          e.preventDefault()
          panel.focus()
          return
        }
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement
        if (e.shiftKey) {
          if (active === first || !panel.contains(active)) {
            e.preventDefault()
            last.focus()
          }
        } else if (active === last || !panel.contains(active)) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`bg-surface w-full rounded-xl p-6 shadow-xl outline-none ${className}`}
      >
        {children}
      </div>
    </div>
  )
}
