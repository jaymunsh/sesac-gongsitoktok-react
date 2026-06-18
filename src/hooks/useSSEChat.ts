// ============================================================
// SSE 스트리밍 채팅 커스텀 훅
//
// [전체 흐름]
// 1. sendMessage 호출 → chatStore에 유저 메시지 추가
// 2. isStreaming: true → 입력창 비활성화, 중단 버튼 표시
// 3. streamChat 서비스 함수 호출 (fetch SSE 또는 mock)
// 4. onToken 콜백 → chatStore.appendToken → 실시간 렌더링
// 5. onDone 콜백 → chatStore.finalizeAssistantMessage → isStreaming: false
// 6. stopStreaming → AbortController.abort() → 스트리밍 즉시 중단
//
// [AbortController]
// useRef로 유지 → 컴포넌트 리렌더링 시에도 참조 유지
// 새 메시지 전송 전에 이전 컨트롤러 abort 후 새로 생성
// ============================================================

import { useRef, useCallback } from 'react';
import { useChatStore } from '../store/chatStore';
import { streamChat } from '../services/chat';

export function useSSEChat(companyId: string) {
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    messages,
    isStreaming,
    streamingContent,
    addUserMessage,
    appendToken,
    finalizeAssistantMessage,
    setIsStreaming,
  } = useChatStore();

  const sendMessage = useCallback(
    async (question: string) => {
      if (!question.trim() || isStreaming) return;

      // 이전 스트림이 있으면 중단
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      // 1. 유저 메시지를 스토어에 추가
      addUserMessage(question);
      setIsStreaming(true);

      // 2. SSE 스트리밍 시작
      await streamChat({
        companyId,
        question,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
        signal: controller.signal,

        // token 이벤트: 글자 하나씩 스토어에 누적
        onToken: (token) => appendToken(token),

        // done 이벤트: 스트리밍 완료 → 메시지 확정
        onDone: (_sessionId) => {
          finalizeAssistantMessage();
          // TODO: sessionId를 받아서 히스토리 저장 로직 추가 가능
        },

        // error 이벤트: 에러 처리
        onError: (msg) => {
          appendToken(`\n\n[오류: ${msg}]`);
          finalizeAssistantMessage();
        },
      });
    },
    [
      companyId,
      isStreaming,
      messages,
      addUserMessage,
      appendToken,
      finalizeAssistantMessage,
      setIsStreaming,
    ],
  );

  /** 스트리밍 중단 버튼 클릭 시 호출 */
  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    finalizeAssistantMessage();
  }, [finalizeAssistantMessage]);

  return {
    messages,
    isStreaming,
    streamingContent,  // 실시간 누적 중인 글자 → ChatPanel에서 표시
    sendMessage,
    stopStreaming,
  };
}
