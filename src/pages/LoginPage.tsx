import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { login } from '../services/auth';

export default function LoginPage() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login({ userId, password });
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
        <div className="text-center mb-8">
          <img
            src="/logo.png"
            alt="공시 톡톡 로고"
            className="h-16 w-auto object-contain mx-auto mb-3"
          />
          <h1 className="text-xl font-bold text-slate-800">공시 톡톡</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <h2 className="text-base font-semibold text-slate-700 mb-6 flex items-center gap-2">
            <span className="text-green-700">✓</span> 로그인
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="아이디 (영문/숫자)"
              required
              className="
                w-full px-4 py-3 rounded-lg border border-slate-200 text-sm
                focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500
                placeholder-slate-400
              "
            />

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

            {error && (
              <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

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

          <div className="flex justify-center gap-4 mt-6 text-xs text-slate-400">
            <button className="hover:text-slate-600 transition-colors">비밀번호 찾기</button>
            <span>|</span>
            <button className="hover:text-slate-600 transition-colors">아이디 찾기</button>
            <span>|</span>
            <Link to="/signup" className="hover:text-green-700 font-medium transition-colors">
              회원가입
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
