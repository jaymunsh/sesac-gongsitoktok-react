// ============================================================
// 로그인 필요 안내 모달
// - 비로그인 사용자가 챗봇 진입 시 표시
// - [로그인] 클릭 → /login 으로 navigate (state.from 으로 원래 경로 전달)
// - [취소] / ESC / 배경 클릭 → 모달만 닫기
// - LogoutModal / NewChatConfirmModal 디자인 톤 차용
// ============================================================

import { useEffect } from 'react';

interface LoginRequiredModalProps {
  open: boolean;
  onConfirm: () => void;   // [로그인] 클릭 — 호출 측이 navigate('/login', { state: { from } }) 처리
  onCancel: () => void;
}

export default function LoginRequiredModal({ open, onConfirm, onCancel }: LoginRequiredModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="로그인 필요"
    >
      <div
        className="bg-white rounded-xl shadow-xl p-7 w-80 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-green-50 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-green-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
          </svg>
        </div>

        <p className="text-base font-semibold text-slate-800 mb-2">
          로그인이 필요한 서비스에요
        </p>
        <p className="text-xs text-slate-500 mb-6">
          공시 챗봇은 로그인 후 이용 가능해요.
        </p>

        <div className="flex gap-3 justify-center">
          <button
            onClick={onConfirm}
            className="px-6 py-2 bg-green-700 text-white rounded-lg font-medium hover:bg-green-800 transition-colors"
          >
            로그인
          </button>
          <button
            onClick={onCancel}
            className="px-6 py-2 border border-slate-300 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
