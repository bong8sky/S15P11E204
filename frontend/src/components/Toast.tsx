/**
 * 하단 중앙 고정 토스트 — 시안(front.zip handoff components/Toast) 이식.
 * message가 비어 있으면 렌더하지 않는다. 표시/자동 소멸은 hooks/useToast가 담당.
 *
 * 시안과 다른 점: 시안은 bottom 36px 고정인데, 모바일은 하단 탭바(58px+safe-area)가
 * 가리므로 86px로 올린다 (좋아요 목록에서 먼저 쓰던 보정값).
 */
export default function Toast({ message }: { message: string }) {
  if (!message) return null
  return (
    <p
      role="status"
      aria-live="polite"
      className="bg-ink text-surface fixed bottom-[86px] left-1/2 z-[90] max-w-[min(90vw,540px)] -translate-x-1/2 rounded-[10px] px-5 py-[11px] text-center text-[13.5px] break-keep shadow-lg md:bottom-9"
    >
      {message}
    </p>
  )
}
