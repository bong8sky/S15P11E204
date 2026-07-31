import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

import { bootstrapAuth } from '@/api/client'
import { router } from '@/router'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 서버 데이터는 TanStack Query가 정본이다. Zustand에 복사해두지 않는다.
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/**
 * msw 워커 시작. DEV 가드 + 동적 import라 프로덕션 번들에는 msw가 포함되지 않는다.
 * 첫 요청(bootstrapAuth)보다 먼저 시작해야 가로채기가 빠짐없이 걸린다.
 */
async function enableMocking() {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true') {
    const { worker } = await import('./mocks/browser')
    // 목이 없는 요청(auth 등)은 실서버로 통과시킨다.
    await worker.start({ onUnhandledRequest: 'bypass' })
  }
}

void enableMocking()
  .catch((error: unknown) => {
    // 목 워커가 못 떠도(스테일 워커 파일, secure context 아님 등) 앱은 떠야 한다.
    // 실패는 "목 없음"으로 강등하고 그대로 렌더한다.
    console.error('[msw] 워커 시작 실패 — 목 없이 실행합니다.', error)
  })
  .then(() => {
  // 렌더보다 먼저 재발급을 쏜다(await하지 않음). 응답이 오기 전까지 가드가
  // isBootstrapping을 보고 판단을 미루므로 로그인 화면이 번쩍이지 않는다.
  void bootstrapAuth()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        {/* 개발 모드에서만 렌더되고 프로덕션 번들에서는 패키지가 알아서 빠진다. */}
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </StrictMode>,
  )
})
