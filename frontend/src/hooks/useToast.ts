import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 단일 슬롯 토스트 — 새 메시지가 이전 것을 교체하고 2600ms 후 자동 소멸 (시안 공통값).
 * components/Toast와 짝으로 쓴다: const { toast, showToast } = useToast() → <Toast message={toast} />
 */
export function useToast() {
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((msg: string) => {
    if (timer.current) clearTimeout(timer.current)
    setMessage(msg)
    timer.current = setTimeout(() => setMessage(''), 2600)
  }, [])

  // 언마운트 시 타이머 정리 — 안 하면 사라진 컴포넌트의 setState가 호출된다.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  return { toast: message, showToast: show }
}
