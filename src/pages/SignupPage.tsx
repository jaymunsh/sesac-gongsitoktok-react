// ============================================================
// 회원가입 페이지
// - 이름 + 이메일 + 비밀번호 + 비밀번호 확인 폼
// - 가입 성공 시 자동 로그인 → 메인페이지 이동
// ============================================================

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { signup } from '../services/auth';

export default function SignupPage() {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.');
      return;
    }

    setIsLoading(true);
    try {
      const { user } = await signup({ name, email, password });
      setAuth(user);
      navigate('/');
    } catch (err) {
      setError((err as Error).message || '회원가입에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        {/* 로고 */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-green-700 rounded-xl flex items-center justify-center mx-auto mb-3">
            <span className="text-white font-bold">KT</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">회원가입</h1>
        </div>

        {/* 폼 카드 */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 이름 */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                이름
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="이름을 입력하세요"
                required
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            {/* 이메일 */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                이메일
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="이메일을 입력하세요"
                required
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            {/* 비밀번호 */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                비밀번호
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상"
                required
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            {/* 비밀번호 확인 */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                비밀번호 확인
              </label>
              <input
                type="password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="비밀번호를 다시 입력하세요"
                required
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            {/* 에러 메시지 */}
            {error && (
              <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            {/* 가입 버튼 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-green-700 text-white rounded-lg font-semibold text-sm hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? '가입 중...' : '회원 가입'}
            </button>
          </form>

          {/* 로그인 링크 */}
          <p className="text-center text-xs text-slate-400 mt-4">
            이미 계정이 있으신가요?{' '}
            <Link to="/login" className="text-green-700 font-medium hover:underline">
              로그인
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
