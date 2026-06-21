// ============================================================
// 챗봇 에러 모달
// - ChatPanel.sendMutation.onError 가 410 외 모든 케이스에서 호출
// - status/code 별 친절한 메시지 매핑 (사용자 입력 보존)
// - 작은 글씨로 오류 코드·traceId 표시 (디버깅·운영자 신고용)
// - [확인] 클릭 시 모달만 닫음 — 호출 측이 입력창 복원 처리
// - LogoutModal/NewChatConfirmModal 디자인 톤 차용
// ============================================================

import { useEffect } from 'react';

interface ChatErrorModalProps {
  open: boolean;
  /** 백엔드 ErrorCode (예: UPSTREAM_TIMEOUT) — 미상이면 'UNKNOWN' */
  code: string;
  /** 요청 추적용 traceId (백엔드 ErrorResponse.traceId 또는 응답 헤더) */
  traceId: string | null;
  onClose: () => void;
}

/**
 * 챗봇 전용 친절 메시지 매핑.
 *
 * - ErrorPage 의 ERROR_PRESETS 와 별도로 두는 이유: 챗봇 톤(이모지·짧은 문장)이 글로벌 에러 페이지와 다름.
 * - 미정의 코드는 default 메시지로 폴백.
 */
const CHAT_ERROR_MESSAGES: Record<string, string> = {
  UPSTREAM_TIMEOUT: '⏱ AI 응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.',
  UPSTREAM_RATE_LIMITED: '🚦 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
  UPSTREAM_UNAVAILABLE: '🔌 AI 서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.',
  UPSTREAM_ERROR: '🛠 AI 서버에 일시적인 문제가 있어요. 잠시 후 다시 시도해 주세요.',
  CONTENT_FILTERED: '⚠️ 정책상 답변할 수 없는 질문이에요.',
  ANSWER_NOT_TRUSTWORTHY: '⚠️ 신뢰할 만한 답변을 만들지 못했어요. 질문을 바꿔 다시 시도해 주세요.',
  CONTEXT_TOO_LONG: '📏 대화가 너무 길어요. 새 채팅을 시작해 주세요.',
  // 응답을 못 받은 케이스 (axios timeout / network) — 백엔드 처리 가능성 있어 안내
  NO_RESPONSE: '📡 응답을 받지 못했어요. 답변이 이미 처리됐을 수도 있어요.\n새로고침하거나 잠시 후 다시 시도해 주세요.',
};
const DEFAULT_MESSAGE = '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';

export default function ChatErrorModal({ open, code, traceId, onClose }: ChatErrorModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const message = CHAT_ERROR_MESSAGES[code] ?? DEFAULT_MESSAGE;

  const handleCopyTrace = async () => {
    if (!traceId) return;
    try {
      await navigator.clipboard.writeText(traceId);
    } catch {
      // 권한 거부 등 — 조용히 무시
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="챗봇 오류"
    >
      <div
        className="bg-white rounded-xl shadow-xl p-7 w-80 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
        </div>

        <p className="text-base font-semibold text-slate-800 leading-relaxed mb-5 whitespace-pre-wrap">
          {message}
        </p>

        <button
          onClick={onClose}
          className="w-full px-6 py-2.5 bg-green-700 text-white rounded-lg font-medium hover:bg-green-800 transition-colors"
        >
          확인
        </button>

        {/* 작은 글씨로 디버깅 정보 — 운영자가 사용자 신고 받을 때 활용 */}
        <div className="mt-4 pt-3 border-t border-slate-100 text-[10px] text-slate-300 leading-tight">
          <div>오류 코드: <span className="font-mono">{code}</span></div>
          {traceId && (
            <button
              onClick={handleCopyTrace}
              className="mt-0.5 font-mono hover:text-slate-500 transition-colors"
              title="클릭하여 traceId 복사"
            >
              traceId: {traceId}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
