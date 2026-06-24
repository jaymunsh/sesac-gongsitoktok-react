import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ChatMessageBubble } from './ChatMessage';
import { SourceModal } from './SourceModal';
import NewChatConfirmModal from './NewChatConfirmModal';
import ChatErrorModal from './ChatErrorModal';
import { useChatStore, newUserMessage, newAssistantMessage } from '../store/chatStore';
import { ask, continueChat, closeRoom } from '../services/chat';

const TIMEOUT_MS = 30 * 60 * 1000;
const TIMEOUT_SECONDS = TIMEOUT_MS / 1000;

/**
 * 백엔드 lastActiveAt 을 기준으로 30분 잔여 시간을 계산하고 1초 주기로 표시.
 *
 * - lastActiveAt 변경 시점에만 reset — `messages.length` 트리거를 쓰면 hydrate(서버 히스토리 일괄 주입) 가
 *   trigger 가 되어 백엔드 기준 잔여 시간이 무용지물이 됨. 따라서 trigger 는 lastActiveAt 자체.
 * - isExpired=true 면 잔여 0 으로 강제 (만료 모드 진입 케이스 — 새로고침 직후 즉시 만료 상태 표시).
 * - lastActiveAt=null 면 30분 그대로 (첫 질문 전).
 */
function useSessionTimer(lastActiveAt: string | null, isExpired: boolean) {
  const computeRemaining = useCallback((iso: string | null): number => {
    if (!iso) return TIMEOUT_SECONDS;
    const elapsedMs = Date.now() - new Date(iso).getTime();
    return Math.max(0, Math.floor((TIMEOUT_MS - elapsedMs) / 1000));
  }, []);

  const [secondsLeft, setSecondsLeft] = useState<number>(
    isExpired ? 0 : computeRemaining(lastActiveAt)
  );

  // lastActiveAt 변경 시 즉시 재계산 (mutation 응답으로 갱신된 시점)
  useEffect(() => {
    setSecondsLeft(isExpired ? 0 : computeRemaining(lastActiveAt));
  }, [lastActiveAt, isExpired, computeRemaining]);

  // 1초 주기 카운트다운
  useEffect(() => {
    if (isExpired) return;
    const interval = setInterval(() => {
      setSecondsLeft(computeRemaining(lastActiveAt));
    }, 1000);
    return () => clearInterval(interval);
  }, [lastActiveAt, isExpired, computeRemaining]);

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
  /** URL roomId 진입 후 hydrate 직후 전달되는 초기 마지막 활동 시각. 이후 응답마다 내부 state 로 갱신 */
  initialLastActiveAt?: string | null;
  /** true 면 만료 모드 — 입력 disable + 배너 표시 */
  isExpired?: boolean;
  /** /ask 응답으로 새 방이 생성됐을 때 — CompanyPage 가 URL queryParam 갱신 */
  onRoomCreated?: (roomId: number, lastActiveAt: string) => void;
  /** 새 채팅 시작 시 호출 — CompanyPage 가 URL queryParam 제거 + resetSession */
  onStartFresh?: () => void;
  onFullscreen?: () => void;
  isFullscreen?: boolean;
  onExpire?: () => void;
  onClose?: () => void;
}

export default function ChatPanel({
  corpCode,
  companyName,
  initialLastActiveAt = null,
  isExpired = false,
  onRoomCreated,
  onStartFresh,
  onFullscreen,
  isFullscreen,
  onExpire,
  onClose,
}: ChatPanelProps) {
  const navigate = useNavigate();
  const { messages, addMessage, removeMessage, closeChat, currentRoomId, setCurrentRoomId } = useChatStore();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showExpireNotice, setShowExpireNotice] = useState(false);
  const [sourceModalMsgId, setSourceModalMsgId] = useState<string | null>(null);
  const activeSourceMsg = sourceModalMsgId !== null
    ? messages.find((m) => m.id === sourceModalMsgId) ?? null
    : null;

  // 새 채팅 시작 confirm 모달
  const [showNewChatConfirm, setShowNewChatConfirm] = useState(false);

  // 챗봇 오류 모달 — code/traceId 분리 보관 (모달 닫혀도 디버깅 정보 즉시 사라지지 않게)
  const [errorModal, setErrorModal] = useState<{ open: boolean; code: string; traceId: string | null }>({
    open: false,
    code: 'UNKNOWN',
    traceId: null,
  });

  // 백엔드 lastActiveAt 을 ChatPanel 내부 state 로 보관 — 응답마다 갱신
  const [lastActiveAt, setLastActiveAt] = useState<string | null>(initialLastActiveAt);
  useEffect(() => {
    setLastActiveAt(initialLastActiveAt);
  }, [initialLastActiveAt]);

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

  const closeMutation = useMutation({
    mutationFn: (roomId: number) => closeRoom(roomId),
  });

  const secondsLeft = useSessionTimer(lastActiveAt, isExpired);

  const handleClose = () => {
    closeChat();
    onClose?.();
  };

  // 활성 세션 중 30분 경과 만료 알림 (isExpired 모드 진입은 별도 — 배너로 표시)
  // 한 만료 사이클당 한 번만 모달 노출 — 사용자가 모달 닫은 직후 effect 가 재실행되면서
  // lastActiveAt prop 변경(setInitialLastActiveAt(null))이 아직 local state 에 전파되기 전에
  // 다시 setShowExpireNotice(true) 가 호출돼 모달이 즉시 재오픈되는 race 방지.
  const lastNotifiedActiveAtRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      secondsLeft === 0 &&
      !showExpireNotice &&
      !isExpired &&
      lastActiveAt !== null &&
      lastNotifiedActiveAtRef.current !== lastActiveAt
    ) {
      lastNotifiedActiveAtRef.current = lastActiveAt;
      setShowExpireNotice(true);
    }
  }, [secondsLeft, showExpireNotice, isExpired, lastActiveAt]);

  // 만료 모달 액션 — 자동 카운트다운 없이 사용자 명시 선택.
  // 새 채팅 시작은 헤더의 새 채팅 버튼(handleNewChatConfirm) 과 동일한 close→reset 흐름:
  //   close API 로 서버측 방을 명시적으로 종료한 뒤 onStartFresh — 그래야 직후의 activeRoom
  //   refetch 가 이 방을 다시 끌어와 만료 상태를 복원하는 일이 없음.
  //   (410 등 서버측 사전 종료 케이스는 close 호출이 에러로 떨어져도 무시.)
  const handleExpireStartFresh = async () => {
    try {
      const roomId = useChatStore.getState().currentRoomId;
      if (roomId !== null) {
        await closeMutation.mutateAsync(roomId);
      }
    } catch {
      // 이미 닫힌 방(410 등) — 사용자 흐름은 그대로 진행
    } finally {
      setShowExpireNotice(false);
      onStartFresh?.();
    }
  };
  const handleExpireGoMyPage = () => {
    setShowExpireNotice(false);
    navigate('/mypage');
  };
  const handleExpireDismiss = () => {
    setShowExpireNotice(false);
    handleClose();
    onExpire?.();
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const question = inputValue.trim();
    if (!question || sendMutation.isPending || isExpired) return;
    setInputValue('');
    // 낙관적 UI — 즉시 user 말풍선 추가. 에러 발생 시 onError 가 같은 id 로 롤백
    const userMsg = newUserMessage(question);
    addMessage(userMsg);

    sendMutation.mutate(question, {
      onSuccess: (response) => {
        if (currentRoomId === null) {
          setCurrentRoomId(response.roomId);
          onRoomCreated?.(response.roomId, response.lastActiveAt);
        }
        setLastActiveAt(response.lastActiveAt);

        let answer = response.answerText;
        if (response.outOfScope) {
          answer = `현재 ${companyName}에 관한 질문에만 답변할 수 있습니다.${
            response.detectedCompany ? ` (감지된 기업: ${response.detectedCompany})` : ''
          }`;
        }
        const isAnsweredFromDart = !response.outOfScope;
        addMessage(
          newAssistantMessage(answer, {
            sourceContent: isAnsweredFromDart ? response.sourceContent : null,
            groundedScore: isAnsweredFromDart ? response.verification?.groundedScore ?? null : null,
          })
        );
      },
      onError: (error: unknown) => {
        const err = error as {
          response?: { status?: number; data?: { code?: string; traceId?: string } };
        };
        const status = err.response?.status;
        if (status === 410) {
          // 410 — 서버가 만료 통보. 모달 띄우고 사용자가 명시적으로 다음 행동 선택
          setShowExpireNotice(true);
          return;
        }

        // 에러 종류 분기:
        //   ① 응답 있는 에러 (4xx/5xx) — 백엔드가 명확히 실패 응답. 영속화 안 됨 → 롤백 + 입력 복원
        //   ② 응답 없는 에러 (axios timeout / network) — 백엔드가 처리했는지 모름.
        //       프론트 chatApi timeout(95s) ≈ 백엔드 WebClient timeout(90s) 마진이 빡빡해
        //       백엔드는 성공·영속화 했어도 프론트는 응답 못 받는 케이스 존재 →
        //       말풍선 유지 + 입력창 비움 + 모달에 "처리됐을 수 있어요" 안내
        const hasResponse = !!err.response;
        const code = err.response?.data?.code ?? (hasResponse ? 'UNKNOWN' : 'NO_RESPONSE');
        const traceId = err.response?.data?.traceId ?? null;

        if (hasResponse) {
          // 백엔드 응답이 있는 에러 — 안전하게 롤백 + 입력 복원
          removeMessage(userMsg.id);
          setInputValue(question);
        }
        // else: 응답 없는 케이스 — user 말풍선·입력창 그대로 (백엔드 처리 가능성 보호)

        setErrorModal({ open: true, code, traceId });
      },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ── 새 채팅 시작 흐름 ──
  const handleNewChatClick = () => {
    if (currentRoomId === null) return;
    setShowNewChatConfirm(true);
  };

  const handleNewChatConfirm = async () => {
    try {
      // 활성 모드면 close API 호출, 만료 모드면 생략 (멱등이지만 round-trip 회피)
      if (!isExpired && currentRoomId !== null) {
        await closeMutation.mutateAsync(currentRoomId);
      }
    } catch {
      // close 실패해도 사용자 흐름은 진행 — 백엔드 close 가 멱등이라 무해
    } finally {
      setShowNewChatConfirm(false);
      onStartFresh?.();
    }
  };

  const inputDisabled = sendMutation.isPending || isExpired;
  const inputPlaceholder = isExpired
    ? '이전 채팅이 만료되어 입력할 수 없습니다'
    : sendMutation.isPending
    ? '답변 생성 중...'
    : '무엇이든 물어보세요';

  return (
    <div className="relative flex flex-col h-full bg-white border-l border-slate-200 chat-panel-enter">

      {/* 헤더 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-green-700">
        <div>
          <p className="text-xs text-green-200">공시 AI 어시스턴트</p>
          <h3 className="text-sm font-bold text-white">{companyName}</h3>
        </div>
        <div className="flex items-center gap-2">
          {/* 새 채팅 버튼 — currentRoomId 가 있을 때만 노출, 타이머 좌측 */}
          {currentRoomId !== null && (
            <button
              onClick={handleNewChatClick}
              disabled={closeMutation.isPending}
              className="w-8 h-8 flex items-center justify-center text-green-200 hover:text-white hover:bg-green-600 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="새 채팅 시작"
              title="새 채팅 시작"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
            </button>
          )}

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

      {/* 만료 모드 배너 — 진입 시점부터 만료 케이스 */}
      {isExpired && (
        <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-3">
          <p className="text-xs text-amber-800">
            이전 채팅이 만료됐어요. 같은 회사로 새 채팅을 시작하시려면 우측 버튼을 누르세요.
          </p>
          <button
            onClick={() => onStartFresh?.()}
            className="flex-shrink-0 px-3 py-1.5 text-xs font-semibold text-white bg-green-700 rounded-md hover:bg-green-800 transition-colors"
          >
            새 채팅 시작
          </button>
        </div>
      )}

      {/* 만료 알림 오버레이 (활성 중 30분 경과 or 410 응답) — 자동 닫힘 없이 사용자 명시 선택 */}
      {showExpireNotice && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="mx-4 bg-white rounded-2xl shadow-2xl p-6 flex flex-col items-center gap-4 text-center max-w-sm w-full">
            <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 1 1-20 0 10 10 0 0 1 20 0z" />
              </svg>
            </div>
            <div>
              <p className="text-base font-bold text-slate-800">세션이 만료되었습니다</p>
              <p className="text-xs text-slate-500 mt-1">마지막 대화 후 30분이 경과했어요</p>
            </div>
            <div className="flex flex-col gap-2 w-full">
              <button
                onClick={handleExpireStartFresh}
                disabled={closeMutation.isPending}
                className="w-full py-2.5 text-sm font-semibold text-white bg-green-700 rounded-xl hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {closeMutation.isPending ? '준비 중...' : '새 채팅 시작'}
              </button>
              <button
                onClick={handleExpireGoMyPage}
                disabled={closeMutation.isPending}
                className="w-full py-2.5 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                마이페이지에서 확인
              </button>
            </div>
            <button
              onClick={handleExpireDismiss}
              disabled={closeMutation.isPending}
              className="text-xs text-slate-400 hover:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              그냥 닫기
            </button>
          </div>
        </div>
      )}

      {/* 메시지 목록 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar bg-slate-50">
        {messages.length === 0 && !sendMutation.isPending && !isExpired && (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 gap-2 py-8">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-2xl">
              💬
            </div>
            <p className="text-sm font-medium text-slate-500">{companyName} 공시 자료를 바탕으로</p>
            <p className="text-xs">궁금한 점을 물어보세요</p>
          </div>
        )}

        {messages.map((msg) => (
          <ChatMessageBubble
            key={msg.id}
            message={msg}
            hasSource={msg.role === 'assistant' && !!msg.sourceContent}
            onOpenSource={
              msg.role === 'assistant' && !!msg.sourceContent
                ? () => setSourceModalMsgId(msg.id)
                : undefined
            }
          />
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
            disabled={inputDisabled}
            placeholder={inputPlaceholder}
            className="
              flex-1 px-4 py-2.5 text-sm rounded-full border border-slate-200
              focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500
              disabled:bg-slate-50 disabled:text-slate-400
              transition-colors
            "
          />
          <button
            onClick={handleSend}
            disabled={inputDisabled || !inputValue.trim()}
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

      {/* 출처 모달 */}
      <SourceModal
        open={activeSourceMsg !== null}
        sourceContent={activeSourceMsg?.sourceContent ?? null}
        groundedScore={activeSourceMsg?.groundedScore ?? null}
        onClose={() => setSourceModalMsgId(null)}
      />

      {/* 새 채팅 시작 confirm 모달 */}
      <NewChatConfirmModal
        open={showNewChatConfirm}
        isProcessing={closeMutation.isPending}
        onConfirm={handleNewChatConfirm}
        onCancel={() => setShowNewChatConfirm(false)}
      />

      {/* 챗봇 오류 모달 */}
      <ChatErrorModal
        open={errorModal.open}
        code={errorModal.code}
        traceId={errorModal.traceId}
        onClose={() => setErrorModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
