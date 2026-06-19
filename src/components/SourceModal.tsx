import { useEffect } from 'react';

/**
 * 답변 출처 모달.
 *
 * - 본문: tb_qa_history.source_content (FastAPI 가 인용 공시 조각을 사람이 읽을 수 있게 포맷한 자유 텍스트)
 * - 우측 하단: 정확도(grounded_score) 0~1 값을 백분율로 표기. null 이면 미표시.
 * - 닫기: 외부 오버레이 클릭 · ESC · 우측 상단 ✕ 버튼.
 */
interface SourceModalProps {
  open: boolean;
  sourceContent: string | null;
  groundedScore: number | null;
  onClose: () => void;
}

export function SourceModal({ open, sourceContent, groundedScore, onClose }: SourceModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const hasScore = typeof groundedScore === 'number' && !Number.isNaN(groundedScore);
  const scorePct = hasScore ? (groundedScore! * 100).toFixed(1) : null;
  const scoreTone =
    !hasScore ? 'bg-slate-100 text-slate-500'
      : groundedScore! >= 0.8 ? 'bg-green-100 text-green-700'
      : groundedScore! >= 0.5 ? 'bg-amber-100 text-amber-700'
      : 'bg-rose-100 text-rose-700';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="답변 출처"
    >
      <div
        className="w-full max-w-2xl max-h-[80vh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-400">참고</p>
            <p className="text-sm font-bold text-slate-800">답변 출처</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          {sourceContent ? (
            <pre className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 font-sans">
              {sourceContent}
            </pre>
          ) : (
            <p className="text-sm text-slate-400 text-center py-10">
              이 답변에 대한 출처 정보가 없습니다.
            </p>
          )}
        </div>

        <div className="flex items-center justify-end px-5 py-3 border-t border-slate-100 bg-slate-50">
          <span
            className={`text-xs font-semibold px-2.5 py-1 rounded-full ${scoreTone}`}
            title="답변이 출처 근거에 결합된 정도 (참고 지표)"
          >
            정확도 {scorePct !== null ? `${scorePct}%` : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
