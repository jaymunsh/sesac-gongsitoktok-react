// ============================================================
// 앱 루트 컴포넌트
// - RouterProvider: 라우터 적용
// - QueryClientProvider: TanStack Query 전역 설정
// - 앱 시작 시 authStore.initFromStorage() 호출
//   → localStorage 토큰 확인 → 새로고침해도 로그인 유지
// ============================================================

import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from './router';
import { useAuthStore } from './store/authStore';

// TanStack Query 클라이언트 설정
// - retry 1: 실패 시 1번만 재시도
// - refetchOnWindowFocus false: 탭 전환 시 자동 재조회 비활성화
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const initFromStorage = useAuthStore((s) => s.initFromStorage);

  // 앱 최초 마운트 시 localStorage 토큰으로 로그인 상태 복원
  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
