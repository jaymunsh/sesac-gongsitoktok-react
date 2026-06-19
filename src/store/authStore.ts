import { create } from 'zustand';
import type { UserMe } from '../types';

interface AuthState {
  token: string | null;
  user: UserMe | null;
  isLoggedIn: boolean;
  setToken: (token: string) => void;
  setUser: (user: UserMe) => void;
  setAuth: (token: string, user: UserMe) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoggedIn: false,

  setToken: (token) => set({ token, isLoggedIn: true }),
  setUser: (user) => set({ user }),
  setAuth: (token, user) => set({ token, user, isLoggedIn: true }),
  clearAuth: () => set({ token: null, user: null, isLoggedIn: false }),
}));
