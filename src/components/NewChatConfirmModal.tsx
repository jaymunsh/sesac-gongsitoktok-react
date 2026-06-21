// ============================================================
// 새 채팅 시작 확인 모달
// - ChatPanel 헤더의 새 채팅 버튼이 호출
// - 확인 시 현재 방을 close 처리(활성 모드) 후 빈 패널로 전환
// - 만료 모드면 close API 호출 생략 (이미 닫혀있음 — 멱등이라 호출해도 무해하지만 round-trip 회피)
// - 배경 클릭 / 아니오 / ESC 로 닫힘. 처리 중엔 버튼 disable
// - LogoutModal 의 디자인 톤 그대로 차용
// ============================================================

import { useEffect } from 'react';

interface NewChatConfirmModalProps {
  open: boolean;
  /** 처리 중 (close API 호출 중) — 버튼 disable */
  isProcessing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function NewChatConfirmModal({
  open,
  isProcessing,
  onConfirm,
  onCancel,
}: NewChatConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, isProcessing, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40"
      onClick={isProcessing ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="새 채팅 시작 확인"
    >
      <div
        className="bg-white rounded-xl shadow-xl p-8 w-80 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-lg font-semibold text-slate-800 mb-2">
          새 채팅을 시작할까요?
        </p>
        <p className="text-xs text-slate-500 mb-6">
          현재 채팅은 종료되고 마이페이지에서<br></br>다시 볼 수 있어요.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={onConfirm}
            disabled={isProcessing}
            className="px-6 py-2 bg-green-700 text-white rounded-lg font-medium hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isProcessing ? '처리 중...' : '새로 시작'}
          </button>
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="px-6 py-2 border border-slate-300 text-slate-600 rounded-lg font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
