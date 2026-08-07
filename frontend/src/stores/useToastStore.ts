import { create } from 'zustand'

export interface Toast {
  id: number
  type: 'success' | 'error'
  message: string
}

interface ToastState {
  toasts: Toast[]
  show: (type: Toast['type'], message: string) => void
  dismiss: (id: number) => void
}

const AUTO_DISMISS_MS = 3500

let nextId = 0

/**
 * 화면 어디서든(사이드바 셸 안팎 상관없이) 띄우는 짧은 알림 배너.
 * GitHub 연동 결과처럼 "풀 페이지 리다이렉트로 돌아온 직후" 보여줄 일회성 메시지가
 * 필요해서 만들었다 — 외부 라이브러리 없이 Zustand + 컴포넌트 하나로 충분한 규모다.
 */
export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  show: (type, message) => {
    const id = nextId++
    set((state) => ({ toasts: [...state.toasts, { id, type, message }] }))
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
    }, AUTO_DISMISS_MS)
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))
