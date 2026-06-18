// ============================================================
// 채팅 메시지 버블 컴포넌트
// - role='user'   → 오른쪽 정렬, 초록 배경
// - role='assistant' → 왼쪽 정렬, 흰색 배경 + 테두리
// - isStreaming=true → 커서 깜빡임 효과 (streamingContent 표시 중)
// ============================================================

import type { ChatMessage as ChatMessageType } from '../types';

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessageBubble({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      {/* Assistant 아바타 */}
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-green-700 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">
          AI
        </div>
      )}

      <div
        className={`
          max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed
          ${
            isUser
              ? 'bg-green-700 text-white rounded-br-sm'
              : 'bg-white border border-slate-200 text-slate-700 rounded-bl-sm shadow-sm'
          }
        `}
      >
        {message.content}
      </div>

      {/* User 아바타 */}
      {isUser && (
        <div className="w-7 h-7 rounded-full bg-slate-300 flex items-center justify-center text-slate-600 text-xs font-bold ml-2 flex-shrink-0 mt-1">
          나
        </div>
      )}
    </div>
  );
}

// 스트리밍 중인 assistant 메시지 (실시간으로 글자가 쌓임)
interface StreamingMessageProps {
  content: string;
}

export function StreamingMessage({ content }: StreamingMessageProps) {
  return (
    <div className="flex justify-start mb-3">
      <div className="w-7 h-7 rounded-full bg-green-700 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">
        AI
      </div>
      <div className="max-w-[75%] px-4 py-2.5 rounded-2xl rounded-bl-sm text-sm leading-relaxed bg-white border border-slate-200 text-slate-700 shadow-sm">
        {/* 실시간 누적 텍스트 + 깜빡이는 커서 */}
        <span>{content}</span>
        <span className="streaming-cursor" />
      </div>
    </div>
  );
}
