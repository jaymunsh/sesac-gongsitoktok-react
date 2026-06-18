import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vite 설정
// - React 플러그인: JSX 변환
// - Tailwind 플러그인: CSS 유틸리티 클래스 처리
// - server.proxy: 개발 환경에서 /api 요청을 백엔드로 프록시 (CORS 우회)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/frankfurter': {
        target: 'https://api.frankfurter.app',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/frankfurter/, ''),
      },
    },
  },
})
