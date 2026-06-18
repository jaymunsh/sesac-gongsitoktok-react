// ============================================================
// 라우터 정의
// - createBrowserRouter: HTML5 History API 기반
// - Layout: 모든 페이지에 Header를 공통 적용
// - ProtectedRoute: 로그인 필요한 페이지 (mypage, session) 보호
//   → 비로그인 시 /login 으로 리다이렉트
// ============================================================

import { createBrowserRouter, Outlet, Navigate } from 'react-router-dom';
import Header from '../components/Header';
import MainPage from '../pages/MainPage';
import CompanyPage from '../pages/CompanyPage';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import MyPage from '../pages/MyPage';
import ChatHistoryPage from '../pages/ChatHistoryPage';
import { useAuthStore } from '../store/authStore';

// 공통 레이아웃: Header + 페이지 콘텐츠
function Layout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <Outlet />
    </div>
  );
}

// 인증 보호 래퍼: 비로그인 시 /login 리다이렉트
function ProtectedRoute() {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      // 공개 페이지
      { index: true, element: <MainPage /> },
      { path: 'company/:companyId', element: <CompanyPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },

      // 로그인 필요 페이지
      {
        element: <ProtectedRoute />,
        children: [
          { path: 'mypage', element: <MyPage /> },
          { path: 'mypage/session/:sessionId', element: <ChatHistoryPage /> },
        ],
      },
    ],
  },
]);
