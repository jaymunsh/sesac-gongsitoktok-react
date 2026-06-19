import type { UIChatMessage } from '../types';

/**
 * 채팅 말풍선.
 *
 * <p>assistant 답변에 한해 우측 하단 모서리 외부에 회색 원 + 흰색 ? 버튼을 띄움.
 * sourceContent 가 있을 때만 활성화되며, 클릭 시 onOpenSource 콜백 호출.</p>
 *
 * <p>버튼 노출 조건은 콜백 + content 존재 여부로만 판단 — 부모(MyPage·ChatPanel) 가 모달 상태를 관리.</p>
 */
interface ChatMessageProps {
  message: UIChatMessage;
  /** 클릭 시 출처 모달을 열어달라는 콜백. 미전달이면 ? 버튼 미표시 */
  onOpenSource?: () => void;
  /** 출처 본문 존재 여부 — false 면 버튼 미표시 (정확도만 있고 출처 없는 케이스는 의미 없음) */
  hasSource?: boolean;
}

export function ChatMessageBubble({ message, onOpenSource, hasSource }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const showSourceBtn = !isUser && !!onOpenSource && !!hasSource;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-green-700 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">
          AI
        </div>
      )}
      <div className="relative max-w-[75%]">
        <div
          className={`
            px-4 py-2.5 rounded-2xl text-sm leading-relaxed
            ${isUser
              ? 'bg-green-700 text-white rounded-br-sm'
              : 'bg-white border border-slate-200 text-slate-700 rounded-bl-sm shadow-sm'}
          `}
        >
          {message.content}
        </div>
        {showSourceBtn && (
          <button
            onClick={onOpenSource}
            className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-400 hover:bg-slate-500 active:bg-slate-600 text-white text-[10px] font-bold flex items-center justify-center shadow transition-colors"
            aria-label="이 답변의 출처 보기"
            title="출처 보기"
          >
            ?
          </button>
        )}
      </div>
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-slate-300 flex items-center justify-center text-slate-600 text-xs font-bold ml-2 flex-shrink-0 mt-1">
          나
        </div>
      )}
    </div>
  );
}
