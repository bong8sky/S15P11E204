import { useToastStore } from '@/stores/useToastStore'

/**
 * 앱 전역 1개 — main.tsx에 마운트해서 어느 화면에서든(셸 안팎 무관) 뜨게 한다.
 * 클릭하면 자동 소멸을 기다리지 않고 바로 닫힌다.
 */
export default function ToastContainer() {
  const toasts = useToastStore((state) => state.toasts)
  const dismiss = useToastStore((state) => state.dismiss)

  if (toasts.length === 0) return null

  return (
    <div className="fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          role="status"
          onClick={() => dismiss(toast.id)}
          className={`w-full max-w-sm rounded-lg px-4 py-3 text-left text-sm font-medium text-white shadow-lg transition-colors ${
            toast.type === 'success' ? 'bg-brand hover:bg-brand-hover' : 'bg-danger hover:opacity-90'
          }`}
        >
          {toast.message}
        </button>
      ))}
    </div>
  )
}
