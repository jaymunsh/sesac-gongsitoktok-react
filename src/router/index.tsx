import { createBrowserRouter, Outlet, Navigate } from 'react-router-dom';
import Header from '../components/Header';
import MainPage from '../pages/MainPage';
import CompanyPage from '../pages/CompanyPage';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import MyPage from '../pages/MyPage';
import ChatHistoryPage from '../pages/ChatHistoryPage';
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
    ],
  },
]);
