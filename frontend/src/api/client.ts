import axios from 'axios'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * baseURL을 두지 않는다 — vite.config.ts의 dev 프록시(및 배포 시 nginx)가
 * 같은 오리진에서 '/api'를 백엔드로 넘겨준다. 절대 URL을 쓰면 이 프록시를 우회한다.
 */
export const apiClient = axios.create({
  withCredentials: true,
})

apiClient.interceptors.request.use((config) => {
  const accessToken = useAuthStore.getState().accessToken
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// 토큰 재발급 API 명세가 아직 없어 401 재발급 인터셉터는 미구현 상태.
// 명세 확정되면 공유 Promise 1개로 합치는 재발급→재시도 로직을 여기에 추가한다.
