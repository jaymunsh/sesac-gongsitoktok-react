import api from './api';
import { useAuthStore } from '../store/authStore';
import { getMe } from './user';
import type { LoginRequest, SignupRequest, LoginResponse, SignupResponse } from '../types';

/** 로그인 → accessToken 메모리 저장 + 사용자 정보 로드 */
export async function login(body: LoginRequest): Promise<void> {
  const { data } = await api.post<LoginResponse>('/api/v1/auth/login', body);
  useAuthStore.getState().setToken(data.accessToken);
  const user = await getMe();
  useAuthStore.getState().setUser(user);
}

/** 회원가입 → 자동 로그인 없음, 호출 측에서 /login 이동 처리 */
export async function signup(body: SignupRequest): Promise<SignupResponse> {
  const { data } = await api.post<SignupResponse>('/api/v1/auth/signup', body);
  return data;
}

/** 로그아웃 → Refresh Token 쿠키 서버 측 무효화 + 클라이언트 상태 초기화 */
export async function logout(): Promise<void> {
  try {
    await api.post('/api/v1/auth/logout');
  } finally {
    useAuthStore.getState().clearAuth();
  }
}

// 앱 라이프사이클 동안 단 한 번만 세션 복원 시도하도록 보장하는 가드.
// React 18+ 의 <StrictMode> 는 development 에서 useEffect 를 의도적으로 두 번 호출하기 때문에,
// 모듈 레벨 Promise 캐시가 없으면 /auth/refresh 가 동시에 두 번 발사된다.
// 백엔드는 두 번째 호출의 같은 옛 쿠키를 "이미 revoke 된 토큰의 재사용" 으로 판단해
// 도난 의심 → 해당 사용자의 모든 refresh token 일괄 revoke + REFRESH_TOKEN_REUSED 응답을 한다.
// 결과적으로 로그인 직후 새로고침만으로 세션이 통째로 깨지는 사고가 발생.
let restorePromise: Promise<void> | null = null;

/** 앱 시작 시 Refresh Token 쿠키로 세션 복원 시도 (앱 수명 동안 1회만 실제 호출). */
export async function tryRestoreSession(): Promise<void> {
  if (restorePromise) {
    return restorePromise;
  }
  restorePromise = (async () => {
    try {
      const { data } = await api.post<{ accessToken: string }>('/api/v1/auth/refresh');
      useAuthStore.getState().setToken(data.accessToken);
      const user = await getMe();
      useAuthStore.getState().setUser(user);
    } catch {
      // 쿠키 없음 or 만료 → 비로그인 유지
    } finally {
      // 성공·실패 무관 — 인증 상태 결정이 끝났음을 라우터에 통보.
      // 이 신호 전에는 ProtectedRoute 가 결과를 기다리고, 이후에 비로그인이면 /login 으로 이동한다.
      useAuthStore.getState().markAuthChecked();
    }
  })();
  return restorePromise;
}
