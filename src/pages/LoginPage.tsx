// ============================================================
// 로그인 페이지
// - 검증: 빈값(trim) 만 사전 차단. 그 외 모든 검증은 백엔드가 응답으로 알림
// - 백엔드 ErrorCode 별 alert 분기:
//     · INVALID_TOKEN          → 아이디/비밀번호 불일치
//     · INVALID_LOGIN_METHOD   → 소셜 로그인 전용 계정
//     · USER_WITHDRAWN         → 탈퇴 처리된 계정
//     · VALIDATION_FAILED      → 빈 입력 등
//     · 그 외                  → 일반 메시지
// - 성공 시 navigate('/')
// ============================================================

import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { login } from '../services/auth';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // 로그인 요구 시 원래 경로 (예: 상세페이지에서 챗봇 진입 시도 → /login 으로 진입)
  // 성공 후 자동 복귀. 없으면 메인페이지로.
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // ── 프론트 사전 검증 (빈값만) ──
    if (!userId.trim()) {
      alert('아이디를 입력해 주세요.');
      return;
    }
    if (!password) {
      alert('비밀번호를 입력해 주세요.');
      return;
    }

    // ── 백엔드 호출 ──
    setIsLoading(true);
    try {
      await login({ userId, password });
      navigate(from, { replace: true });
    } catch (err) {
      const code = (err as { response?: { data?: { code?: string } } })
        ?.response?.data?.code;
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;

      // 백엔드 ErrorCode 별 친절 안내
      if (code === 'INVALID_TOKEN') {
        // 보안상 "아이디 없음" vs "비밀번호 틀림" 을 구분하지 않음 (정보 노출 차단)
        alert('아이디 또는 비밀번호가 올바르지 않아요.');
      } else if (code === 'INVALID_LOGIN_METHOD') {
        alert(
          '이 계정은 소셜 로그인 전용이에요. 해당 소셜 로그인으로 시도해 주세요.'
        );
      } else if (code === 'USER_WITHDRAWN') {
        alert('탈퇴 처리된 계정이에요. 새 계정으로 가입해 주세요.');
      } else if (code === 'VALIDATION_FAILED') {
        alert(message ?? '입력값을 확인해 주세요.');
      } else {
        alert(message ?? '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.');
      }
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
              placeholder="아이디"
              required
              maxLength={20}
              autoComplete="username"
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
              maxLength={100}
              autoComplete="current-password"
              className="
                w-full px-4 py-3 rounded-lg border border-slate-200 text-sm
                focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500
                placeholder-slate-400
              "
            />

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
            <Link to="/signup" className="hover:text-green-700 font-medium transition-colors">
              회원가입
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
