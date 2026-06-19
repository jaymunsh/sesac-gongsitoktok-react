import { create } from 'zustand';
import type { UserMe } from '../types';

interface AuthState {
  token: string | null;
  user: UserMe | null;
  isLoggedIn: boolean;
  // 앱 부팅 시 tryRestoreSession() 이 끝났는지 여부.
  // ProtectedRoute 가 isAuthChecked=false 동안 결과를 기다려야 한다 — 안 그러면 새로고침 시 보호 페이지가
  // isLoggedIn 의 초기값(false) 만 보고 /login 으로 즉시 튕긴다 (refresh 완료 전 race).
  isAuthChecked: boolean;
  setToken: (token: string) => void;
  setUser: (user: UserMe) => void;
  setAuth: (token: string, user: UserMe) => void;
  clearAuth: () => void;
  markAuthChecked: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoggedIn: false,
  isAuthChecked: false,

  setToken: (token) => set({ token, isLoggedIn: true }),
  setUser: (user) => set({ user }),
  setAuth: (token, user) => set({ token, user, isLoggedIn: true }),
  // 로그아웃은 명시적 사용자 액션 — 인증 체크는 이미 끝난 상태이므로 isAuthChecked 는 유지
  clearAuth: () => set({ token: null, user: null, isLoggedIn: false }),
  markAuthChecked: () => set({ isAuthChecked: true }),
}));
