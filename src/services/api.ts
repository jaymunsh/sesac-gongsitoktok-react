// ============================================================
// Axios 공통 인스턴스 설정
// - baseURL: 환경변수로 관리 (개발: Vite 프록시 → /api, 운영: 실제 도메인)
// - 요청 인터셉터: Authorization 헤더에 토큰 자동 첨부
// - 응답 인터셉터: 401 → 로그아웃 처리, 공통 에러 핸들링
// ============================================================

import axios from 'axios';

const api = axios.create({
  // VITE_API_BASE_URL이 없으면 Vite 프록시가 처리하는 '/api' 사용
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// 요청 인터셉터: localStorage에 저장된 토큰을 Authorization 헤더에 자동 첨부
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터: 401 Unauthorized → 토큰 삭제 후 로그인 페이지로 이동
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default api;
