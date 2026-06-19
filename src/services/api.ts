// #TODO: VITE_API_BASE_URL
// 배포 시 프로젝트 루트에 .env 파일을 만들고 아래 줄을 추가하세요:
//   VITE_API_BASE_URL=http://[실제 서버 주소]
// 개발 중에는 http://localhost:8080 으로 고정됩니다.
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const BASE_URL = 'http://localhost:8080';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
  withCredentials: true, // Refresh Token httpOnly 쿠키 자동 송수신
});

// 요청 인터셉터: Zustand 메모리 토큰 → Authorization 헤더 첨부
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;

// 응답 인터셉터: 401 → refresh 1회 재시도
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code as string | undefined;
    const originalRequest = error.config;

    if (status === 401 && !originalRequest._retry) {
      // Refresh Token 탈취 감지 → 재시도 없이 즉시 로그아웃
      if (code === 'REFRESH_TOKEN_REUSED') {
        useAuthStore.getState().clearAuth();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      if (!isRefreshing) {
        isRefreshing = true;
        originalRequest._retry = true;

        try {
          // api 인스턴스 재진입 방지 → 일반 axios로 직접 호출
          const res = await axios.post<{ accessToken: string }>(
            `${BASE_URL}/api/v1/auth/refresh`,
            {},
            { withCredentials: true }
          );
          const newToken = res.data.accessToken;
          useAuthStore.getState().setToken(newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          isRefreshing = false;
          return api(originalRequest);
        } catch {
          isRefreshing = false;
          useAuthStore.getState().clearAuth();
          window.location.href = '/login';
          return Promise.reject(error);
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
