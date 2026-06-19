import { useEffect, useRef } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from './router';
import { tryRestoreSession } from './services/auth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  // React 18+ <StrictMode> 는 development 에서 useEffect 를 의도적으로 두 번 호출한다.
  // useRef 가드로 컴포넌트 단위에서도 한 번만 실행되도록 보장 — services/auth.ts 의 모듈 캐시와 이중 방어.
  const sessionRestoreAttempted = useRef(false);

  useEffect(() => {
    if (sessionRestoreAttempted.current) return;
    sessionRestoreAttempted.current = true;
    // 앱 시작 시 httpOnly 쿠키(Refresh Token)로 세션 복원 시도
    tryRestoreSession();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
