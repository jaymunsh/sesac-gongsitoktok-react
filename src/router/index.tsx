import { createBrowserRouter, Outlet, Navigate } from 'react-router-dom';
import Header from '../components/Header';
import MainPage from '../pages/MainPage';
import CompanyPage from '../pages/CompanyPage';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import MyPage from '../pages/MyPage';
import ChatHistoryPage from '../pages/ChatHistoryPage';
import ErrorPage from '../pages/ErrorPage';
import { useAuthStore } from '../store/authStore';

function Layout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <Outlet />
    </div>
  );
}

function ProtectedRoute() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const isAuthChecked = useAuthStore((s) => s.isAuthChecked);

  // 세션 복원(tryRestoreSession) 이 아직 끝나지 않은 경우 결과를 기다린다.
  // 안 기다리면 새로고침 시 zustand 의 초기 isLoggedIn=false 를 보고 즉시 /login 으로 튕긴다.
  if (!isAuthChecked) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 py-12">
        <div className="text-sm text-slate-400">불러오는 중…</div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    // 자식 라우트에서 throw 되거나 router 가 매칭하지 못한 경우 ErrorPage 가 잡는다.
    errorElement: (
      <div className="flex flex-col min-h-screen">
        <Header />
        <ErrorPage />
      </div>
    ),
    children: [
      { index: true, element: <MainPage /> },
      { path: 'company/:corpCode', element: <CompanyPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },

      {
        element: <ProtectedRoute />,
        children: [
          { path: 'mypage', element: <MyPage /> },
          { path: 'mypage/history/:roomId', element: <ChatHistoryPage /> },
        ],
      },

      // navigate('/error', { state: { code, message?, traceId? } }) 진입점
      { path: 'error', element: <ErrorPage /> },
      // 정의되지 않은 모든 URL (404)
      { path: '*', element: <ErrorPage /> },
    ],
  },
]);
