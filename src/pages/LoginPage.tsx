// ============================================================
// 로그인 페이지
// - 이메일 + 비밀번호 폼
// - 로그인 상태 유지 체크박스
// - 성공 시 authStore.setAuth → 이전 페이지 또는 메인으로 이동
// - 하단 링크: 비밀번호 찾기 | 아이디 찾기 | 회원가입
// ============================================================

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { login } from '../services/auth';

export default function LoginPage() {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { user } = await login({ email, password });
      setAuth(user);
      navigate('/');
    } catch (err) {
      setError((err as Error).message || '로그인에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        {/* 로고 */}
        <div className="text-center mb-8">
          <img
            src="/logo.png"
            alt="공시 톡톡 로고"
            className="h-16 w-auto object-contain mx-auto mb-3"
          />
          <h1 className="text-xl font-bold text-slate-800">공시 톡톡</h1>
        </div>

        {/* 로그인 폼 카드 */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <h2 className="text-base font-semibold text-slate-700 mb-6 flex items-center gap-2">
            <span className="text-green-700">✓</span> ID / 전화번호
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 이메일 입력 */}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="아이디 또는 이메일"
              required
              className="
                w-full px-4 py-3 rounded-lg border border-slate-200 text-sm
                focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500
                placeholder-slate-400
              "
            />

            {/* 비밀번호 입력 */}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호"
              required
              className="
                w-full px-4 py-3 rounded-lg border border-slate-200 text-sm
                focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500
                placeholder-slate-400
              "
            />

            {/* 로그인 상태 유지 */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-green-700"
              />
              <span className="text-sm text-slate-500">로그인 상태 유지</span>
            </label>

            {/* 에러 메시지 */}
            {error && (
              <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            {/* 로그인 버튼 */}
            <button
              type="submit"
              disabled={isLoading}
              className="
                w-full py-3 bg-green-700 text-white rounded-lg font-semibold text-sm
                hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed
                transition-colors
              "
            >
              {isLoading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          {/* 하단 링크 */}
          <div className="flex justify-center gap-4 mt-6 text-xs text-slate-400">
            <button className="hover:text-slate-600 transition-colors">
              비밀번호 찾기
            </button>
            <span>|</span>
            <button className="hover:text-slate-600 transition-colors">
              아이디 찾기
            </button>
            <span>|</span>
            <Link
              to="/signup"
              className="hover:text-green-700 font-medium transition-colors"
            >
              회원가입
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
