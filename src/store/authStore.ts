// ============================================================
// 인증 상태 전역 스토어 (Zustand)
// - user: 로그인한 사용자 정보 (null이면 비로그인)
// - isLoggedIn: 로그인 여부 계산 값
// - setAuth: 로그인 성공 후 user 저장
// - clearAuth: 로그아웃 시 user 초기화
// - initFromStorage: 앱 시작 시 localStorage 토큰으로 세션 복원
// ============================================================

import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  isLoggedIn: boolean;
  setAuth: (user: User) => void;
  clearAuth: () => void;
  /** 앱 최초 로드 시 localStorage 토큰 확인 → 자동 로그인 복원 */
  initFromStorage: () => void;
}

// 첫 렌더 전 동기적으로 토큰 확인 → ProtectedRoute 리다이렉트 방지
const _token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

export const useAuthStore = create<AuthState>((set) => ({
  user: _token ? { id: 'user-001', email: 'user@example.com', name: '사용자' } : null,
  isLoggedIn: !!_token,

  setAuth: (user) => set({ user, isLoggedIn: true }),

  clearAuth: () => set({ user: null, isLoggedIn: false }),

  initFromStorage: () => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      set({
        user: { id: 'user-001', email: 'user@example.com', name: '사용자' },
        isLoggedIn: true,
      });
    }
  },
}));
