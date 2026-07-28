import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      // 개발 서버도 배포(nginx 리버스 프록시)와 같은 오리진으로 맞춘다.
      // 브라우저 입장에서 5173 한 곳만 보이므로 CORS·SameSite 쿠키 문제가 생기지 않고,
      // "로컬에선 되는데 배포에서 안 됨"이 원천 차단된다.
      // API 호출은 항상 상대경로('/api/...')로 한다. 절대 URL을 쓰면 이 프록시를 우회한다.
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
