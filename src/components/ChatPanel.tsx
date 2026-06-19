import { useEffect, useRef, useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ChatMessageBubble } from './ChatMessage';
import { useChatStore, newUserMessage, newAssistantMessage } from '../store/chatStore';
import { ask, continueChat } from '../services/chat';

const TIMEOUT_MS = 30 * 60 * 1000;

function useSessionTimer(trigger: number, isPending: boolean) {
  const lastActivityRef = useRef(Date.now());
  const [secondsLeft, setSecondsLeft] = useState(TIMEOUT_MS / 1000);

  const reset = useCallback(() => {
    lastActivityRef.current = Date.now();
    setSecondsLeft(TIMEOUT_MS / 1000);
  }, []);

  useEffect(() => {
    if (trigger > 0) reset();
  }, [trigger, reset]);

  useEffect(() => {
    if (!isPending && trigger > 0) reset();
  }, [isPending, trigger, reset]);

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      setSecondsLeft(Math.max(0, Math.floor((TIMEOUT_MS - elapsed) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return secondsLeft;
}

function SessionTimerBadge({ secondsLeft }: { secondsLeft: number }) {
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const isExpired = secondsLeft === 0;
  const isDanger = secondsLeft > 0 && secondsLeft <= 60;
  const isWarning = secondsLeft > 60 && secondsLeft <= 300;

  return (
    <div
      className={`
        flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-semibold
        transition-colors select-none
        ${isExpired
          ? 'bg-slate-600 text-slate-300'
          : isDanger
          ? 'bg-red-500/30 text-red-200 animate-pulse'
          : isWarning
          ? 'bg-yellow-400/25 text-yellow-200'
          : 'bg-green-600/40 text-green-100'}
      `}
      title="마지막 채팅 후 30분 경과 시 세션 종료"
    >
      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0z" />
      </svg>
      {isExpired ? '만료' : `${mm}:${ss}`}
    </div>
  );
}

interface ChatPanelProps {
  corpCode: string;
  companyName: string;
  onFullscreen?: () => void;
  isFullscreen?: boolean;
  onExpire?: () => void;
  onClose?: () => void;
}

export default function ChatPanel({ corpCode, companyName, onFullscreen, isFullscreen, onExpire, onClose }: ChatPanelProps) {
  const { messages, addMessage, closeChat, currentRoomId, setCurrentRoomId } = useChatStore();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showExpireNotice, setShowExpireNotice] = useState(false);
  const [closeIn, setCloseIn] = useState(3);

  const sendMutation = useMutation({
    mutationFn: (question: string) => {
      const roomId = useChatStore.getState().currentRoomId;
      if (roomId === null) {
        return ask({ corpCode, question });
      } else {
        return continueChat(roomId, question);
      }
    },
  });

  const secondsLeft = useSessionTimer(messages.length, sendMutation.isPending);

  const handleClose = () => {
    closeChat();
    onClose?.();
  };

  // 세션 타이머 만료 처리
  useEffect(() => {
    if (secondsLeft === 0 && !showExpireNotice) {
      setShowExpireNotice(true);
      setCloseIn(3);
    }
  }, [secondsLeft, showExpireNotice]);

  useEffect(() => {
    if (!showExpireNotice) return;
    if (closeIn <= 0) {
      handleClose();
      onExpire?.();
      return;
    }
    const t = setTimeout(() => setCloseIn((p) => p - 1), 1000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showExpireNotice, closeIn]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const question = inputValue.trim();
    if (!question || sendMutation.isPending) return;
    setInputValue('');
    addMessage(newUserMessage(question));

    sendMutation.mutate(question, {
      onSuccess: (response) => {
        if (response.error !== null) {
          addMessage(newAssistantMessage(`[오류] ${response.error}`));
          return;
        }
        if (currentRoomId === null) {
          setCurrentRoomId(response.roomId);
        }
        let answer = response.answer;
        if (response.outOfScope) {
          answer = `현재 ${companyName}에 관한 질문에만 답변할 수 있습니다.${
            response.detectedCompany ? ` (감지된 기업: ${response.detectedCompany})` : ''
          }`;
        }
        addMessage(newAssistantMessage(answer));
      },
      onError: (error: unknown) => {
        const status = (error as { response?: { status?: number } }).response?.status;
        if (status === 410) {
          setShowExpireNotice(true);
          setCloseIn(3);
        } else {
          addMessage(newAssistantMessage('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'));
        }
      },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="relative flex flex-col h-full bg-white border-l border-slate-200 chat-panel-enter">

      {/* 헤더 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-green-700">
        <div>
          <p className="text-xs text-green-200">공시 AI 어시스턴트</p>
          <h3 className="text-sm font-bold text-white">{companyName}</h3>
        </div>
        <div className="flex items-center gap-2">
          <SessionTimerBadge secondsLeft={secondsLeft} />

          {onFullscreen && (
            <button
              onClick={onFullscreen}
              className="w-8 h-8 flex items-center justify-center text-green-200 hover:text-white hover:bg-green-600 rounded-full transition-colors"
              aria-label={isFullscreen ? '창 축소' : '전체화면'}
            >
              {isFullscreen ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25M9 15H4.5M9 15v4.5M9 15l-5.25 5.25" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
              )}
            </button>
          )}

          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center text-green-200 hover:text-white hover:bg-green-600 rounded-full transition-colors"
            aria-label="채팅 닫기"
          >
            ✕
          </button>
        </div>
      </div>

      {/* 만료 알림 오버레이 */}
      {showExpireNotice && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="mx-4 bg-white rounded-2xl shadow-2xl p-6 flex flex-col items-center gap-3 text-center max-w-xs w-full">
            <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0z" />
              </svg>
            </div>
            <div>
              <p className="text-base font-bold text-slate-800">세션이 만료되었습니다</p>
              <p className="text-xs text-slate-500 mt-1">마지막 대화 후 30분이 경과했습니다</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-full">
              <span className="text-2xl font-bold text-red-500 font-mono w-5 text-center">{closeIn}</span>
              <span className="text-xs text-slate-400">초 후 자동으로 닫힙니다</span>
            </div>
            <button
              onClick={() => { handleClose(); onExpire?.(); }}
              className="w-full py-2 text-sm font-medium text-white bg-green-700 rounded-xl hover:bg-green-800 transition-colors"
            >
              지금 닫기
            </button>
          </div>
        </div>
      )}

      {/* 메시지 목록 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar bg-slate-50">
        {messages.length === 0 && !sendMutation.isPending && (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 gap-2 py-8">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl">
              💬
            </div>
            <p className="text-sm font-medium text-slate-500">{companyName} 공시 자료를 바탕으로</p>
            <p className="text-xs">궁금한 점을 물어보세요</p>
          </div>
        )}

        {messages.map((msg) => (
          <ChatMessageBubble key={msg.id} message={msg} />
        ))}

        {/* 답변 대기 스피너 */}
        {sendMutation.isPending && (
          <div className="flex justify-start mb-3">
            <div className="w-7 h-7 rounded-full bg-green-700 flex items-center justify-center text-white text-xs font-bold mr-2 mt-1">
              AI
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white border border-slate-200 shadow-sm">
              <span className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 bg-green-500 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 입력창 */}
      <div className="px-4 py-3 border-t border-slate-200 bg-white">
        <div className="flex gap-2 items-center">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sendMutation.isPending}
            placeholder={sendMutation.isPending ? '답변 생성 중...' : '무엇이든 물어보세요'}
            className="
              flex-1 px-4 py-2.5 text-sm rounded-full border border-slate-200
              focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500
              disabled:bg-slate-50 disabled:text-slate-400
              transition-colors
            "
          />
          <button
            onClick={handleSend}
            disabled={sendMutation.isPending || !inputValue.trim()}
            className="
              w-10 h-10 flex-shrink-0 flex items-center justify-center
              bg-green-700 text-white rounded-full
              hover:bg-green-800 disabled:opacity-40 disabled:cursor-not-allowed
              transition-colors
            "
            aria-label="전송"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
