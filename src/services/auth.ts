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

/** 앱 시작 시 Refresh Token 쿠키로 세션 복원 시도 */
export async function tryRestoreSession(): Promise<void> {
  try {
    const { data } = await api.post<{ accessToken: string }>('/api/v1/auth/refresh');
    useAuthStore.getState().setToken(data.accessToken);
    const user = await getMe();
    useAuthStore.getState().setUser(user);
  } catch {
    // 쿠키 없음 or 만료 → 비로그인 유지
  }
}
