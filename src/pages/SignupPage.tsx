// ============================================================
// 회원가입 페이지
// - 검증 정책은 백엔드와 동일 (AuthService.signup + PasswordValidator)
//   · userId: 영문 소문자 + 숫자 4~20자
//   · nickname: 1~50자
//   · password: 8자 이상 + 대/소문자·숫자·특수문자 각 1개 이상
//   · password 재입력 일치
// - 검증 실패는 alert. 백엔드 응답 에러도 ErrorCode 별 alert 으로 분기
// - 성공 시 alert + /login 이동 (자동 로그인은 명세상 미수행)
// ============================================================

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signup } from '../services/auth';

// 백엔드와 동일한 정규식 — 즉시 피드백 UX 위해 프론트도 한 번 검증
const USER_ID_PATTERN = /^[a-z0-9]{4,20}$/;
const PASSWORD_PATTERN =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).{8,}$/;
const NICKNAME_MAX = 50;

export default function SignupPage() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // ── 프론트 사전 검증 (백엔드 정책과 동일) ──
    if (!USER_ID_PATTERN.test(userId)) {
      alert('아이디는 영문 소문자와 숫자 4~20자로 입력해 주세요.');
      return;
    }
    const trimmedNickname = nickname.trim();
    if (!trimmedNickname) {
      alert('닉네임을 입력해 주세요.');
      return;
    }
    if (trimmedNickname.length > NICKNAME_MAX) {
      alert(`닉네임은 ${NICKNAME_MAX}자 이하로 입력해 주세요.`);
      return;
    }
    if (!PASSWORD_PATTERN.test(password)) {
      alert(
        '비밀번호는 8자 이상이며 대문자·소문자·숫자·특수문자를 각각 1개 이상 포함해야 해요.'
      );
      return;
    }
    if (password !== passwordConfirm) {
      alert('비밀번호가 일치하지 않습니다.');
      return;
    }

    // ── 백엔드 호출 ──
    setIsLoading(true);
    try {
      await signup({ userId, password, nickname: trimmedNickname });
      alert('회원가입이 완료되었어요. 로그인해 주세요.');
      navigate('/login', { state: { signedUp: true } });
    } catch (err) {
      const code = (err as { response?: { data?: { code?: string } } })
        ?.response?.data?.code;
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;

      // 백엔드 ErrorCode 별 친절 안내
      if (code === 'INVALID_USER_ID_FORMAT') {
        alert('아이디는 영문 소문자와 숫자 4~20자로 입력해 주세요.');
      } else if (code === 'PASSWORD_POLICY_VIOLATION') {
        alert(
          '비밀번호는 8자 이상이며 대문자·소문자·숫자·특수문자를 각각 1개 이상 포함해야 해요.'
        );
      } else if (code === 'USER_ID_DUPLICATED') {
        alert('이미 사용 중인 아이디예요. 다른 아이디로 시도해 주세요.');
      } else if (code === 'VALIDATION_FAILED') {
        alert(message ?? '입력값을 확인해 주세요.');
      } else {
        alert(message ?? '회원가입에 실패했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-xl font-bold text-slate-800">회원가입</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                아이디
              </label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="영문 소문자 + 숫자 4~20자 (예: alice01)"
                required
                minLength={4}
                maxLength={20}
                autoComplete="username"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                닉네임
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="화면에 표시될 이름 (50자 이내)"
                required
                maxLength={NICKNAME_MAX}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                비밀번호
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="8자 이상, 대/소문자·숫자·특수문자 포함"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                비밀번호 확인
              </label>
              <input
                type="password"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="비밀번호를 한 번 더 입력해 주세요"
                required
                minLength={8}
                maxLength={100}
                autoComplete="new-password"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 placeholder-slate-400"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-green-700 text-white rounded-lg font-semibold text-sm hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? '가입 중...' : '회원 가입'}
            </button>
          </form>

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
