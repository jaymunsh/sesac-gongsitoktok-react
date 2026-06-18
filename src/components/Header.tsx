// ============================================================
// 글로벌 헤더 컴포넌트
// - 왼쪽: 사이트 로고 (클릭 시 메인페이지로)
// - 가운데: 사이트 이름
// - 오른쪽: 비로그인 → 로그인/회원가입 버튼, 로그인 → 마이페이지/로그아웃
// - 로그아웃 버튼 클릭 시 LogoutModal 표시
// ============================================================

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import LogoutModal from './LogoutModal';

export default function Header() {
  const { isLoggedIn, user } = useAuthStore();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">

            {/* 왼쪽: 로고 + 사이트명 */}
            <Link
              to="/"
              className="flex items-center gap-3 flex-shrink-0"
            >
              <img
                src="/logo.png"
                alt="공시 톡톡 로고"
                className="h-14 w-auto object-contain"
              />
              <span className="text-2xl sm:text-3xl font-bold text-green-800 tracking-tight">
                공시 톡톡
              </span>
            </Link>

            {/* 오른쪽: 검색창 + 인증 버튼 영역 */}
            <div className="flex items-center gap-3">
              {/* 기업명 검색창 */}
              {/* 수정사항 반영: 헤더 우측 원복 — 검색창 크기를 커지기 전 원래 사이즈로 복원 */}
              <form onSubmit={handleSearch} className="hidden sm:flex items-center">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="기업명"
                    className="w-36 pl-3 pr-8 py-1 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-green-700 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                    </svg>
                  </button>
                </div>
              </form>

              {/* 수정사항 반영: 헤더 우측 원복 — 인증 버튼 크기를 커지기 전 원래 사이즈로 복원 */}
              <div className="flex items-center gap-2">
              {isLoggedIn ? (
                <>
                  {/* 로그인 상태: 사용자 이름 + 마이페이지 + 로그아웃 */}
                  <span className="text-xs text-slate-500 hidden sm:block">
                    {user?.name}님
                  </span>
                  <button
                    onClick={() => navigate('/mypage')}
                    className="px-2.5 py-1 text-xs text-green-700 border border-green-700 rounded-md hover:bg-green-50 transition-colors"
                  >
                    마이페이지
                  </button>
                  <button
                    onClick={() => setShowLogoutModal(true)}
                    className="px-2.5 py-1 text-xs text-slate-600 border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
                  >
                    로그아웃
                  </button>
                </>
              ) : (
                <>
                  {/* 비로그인 상태: 로그인 + 회원가입 */}
                  <button
                    onClick={() => navigate('/login')}
                    className="px-2.5 py-1 text-xs text-green-700 border border-green-700 rounded-md hover:bg-green-50 transition-colors"
                  >
                    로그인
                  </button>
                  <button
                    onClick={() => navigate('/signup')}
                    className="px-2.5 py-1 text-xs text-white bg-green-700 rounded-md hover:bg-green-800 transition-colors"
                  >
                    회원가입
                  </button>
                </>
              )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 로그아웃 확인 모달 */}
      {showLogoutModal && (
        <LogoutModal onClose={() => setShowLogoutModal(false)} />
      )}
    </>
  );
}
