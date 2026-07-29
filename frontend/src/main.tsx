import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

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

// 렌더보다 먼저 재발급을 쏜다(await하지 않음). 응답이 오기 전까지 가드가
// isBootstrapping을 보고 판단을 미루므로 로그인 화면이 번쩍이지 않는다.
void bootstrapAuth()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
