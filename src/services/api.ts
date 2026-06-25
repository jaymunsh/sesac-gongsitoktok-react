// #TODO: VITE_API_BASE_URL
// 배포 시 프로젝트 루트에 .env 파일을 만들고 아래 줄을 추가하세요:
//   VITE_API_BASE_URL=http://[실제 서버 주소]
// 개발 중에는 http://localhost:8080 으로 고정됩니다.
import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// const BASE_URL = 'http://localhost:8080';
const BASE_URL = 'http://192.168.100.48:8080';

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

// 응답 인터셉터: 5xx 시스템 사고 → /error 자동 진입 · 401 → refresh 1회 재시도
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code as string | undefined;
    const traceId = error.response?.data?.traceId as string | undefined;
    const originalRequest = error.config;
    const reqUrl: string = originalRequest?.url ?? '';

    // ===== 5xx 시스템 사고 → ErrorPage 자동 진입 =====
    // 백엔드가 5xx 응답하면 사용자 행동으로 복구 불가 케이스가 대부분 (UPSTREAM_*, INTERNAL_BUG 등).
    // 전체 페이지를 ErrorPage 로 교체하여 명확한 안내 + traceId 제공.
    // 4xx 도메인 에러(폼 입력 오류 등) 는 각 페이지가 인라인으로 처리하도록 그대로 reject.
    if (status !== undefined && status >= 500) {
      const params = new URLSearchParams();
      params.set('code', code ?? 'INTERNAL_BUG');
      if (traceId) params.set('traceId', traceId);
      window.location.href = `/error?${params.toString()}`;
      return Promise.reject(error);
    }

    // 인증 endpoint (`/auth/login`, `/auth/signup`, `/auth/refresh`) 의 401 은 자동 재시도 분기를 타지 않는다.
    // 이유:
    //   - /auth/refresh: 들어가면 같은 옛 쿠키로 또 refresh 시도 → 또 401 → catch 의 window.location.href='/login' 강제 실행
    //   - /auth/login: 로그인 401 (id/pw 불일치) 시 인터셉터가 refresh 시도하면 호출 측 catch 에서 err.response.status 를 못 받음
    //                → LoginPage 가 "아이디/비밀번호 불일치" 안내를 못 하고 페이지가 통째 리로드되어 입력값 손실
    //   - /auth/signup: 회원가입 호출은 토큰 무관 — 같은 이유로 분기 제외
    const isAuthCall = reqUrl.includes('/api/v1/auth/');

    if (status === 401 && !originalRequest._retry && !isAuthCall) {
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

// ============================================================
// 챗봇 전용 axios 인스턴스 (chatApi)
//
// 일반 api 와 분리 이유:
//   1) timeout 95초 — 백엔드 WebClient response timeout 90초 + 망 왕복 5초 마진
//      (LLM 추론 + RAG + 검증·CRAG 단계가 길어질 수 있음. 일반 api 의 10초로는 부족)
//   2) 어떤 에러도 페이지 이동을 일으키지 않음 — 사용자가 입력하던 질문이 사라지지 않게 보호
//      · 5xx 자동 ErrorPage 진입 X
//      · 401 자동 /login 리다이렉트 X
//      · 모든 에러를 reject 만 — 호출 측(챗봇 페이지)이 토스트/모달로 직접 안내
//
// 어떤 호출에 쓰나:
//   - `chat.ts` 의 `ask()`, `continueChat()` 만 (실제 LLM 호출 — 무거움)
//   - 가벼운 조회(listRooms, getRoomMessages) 는 일반 api 그대로 사용
//
// 호출 측 권장 처리 패턴:
//   try {
//     const res = await ask({ corpCode, question });
//     ...
//   } catch (err) {
//     // 토스트/팝업으로 안내. 사용자 입력은 그대로 유지.
//     // err.response?.data?.code, err.response?.data?.traceId 활용 가능.
//   }
// ============================================================
export const chatApi = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 95000,
  withCredentials: true,
});

// 요청 인터셉터: Authorization 헤더 자동 부착 (일반 api 와 동일 정책)
chatApi.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터: 어떤 에러도 페이지 이동 일으키지 않음 — 호출 측에서 직접 처리
// 명시적으로 reject 만 하는 핸들러를 둠으로써 "여기서 redirect 안 한다" 는 의도를 코드로 표현.
chatApi.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export default api;
