// ============================================================
// 채팅 상태 전역 스토어 (Zustand)
//
// [역할 분리]
// - chatStore: 채팅 UI 상태 + 현재 세션 메시지 (클라이언트 상태)
// - TanStack Query (useChatQueries): 히스토리 조회 (서버 상태)
//
// [주요 상태]
// - isChatOpen: 채팅 패널 열림/닫힘 (CompanyPage 레이아웃 제어)
// - messages: 현재 진행 중인 채팅 메시지 목록
// - isStreaming: SSE 스트리밍 진행 중 여부 (입력창 비활성화 제어)
// - streamingContent: 현재 실시간으로 쌓이고 있는 assistant 글자
// ============================================================

import { create } from 'zustand';
import type { ChatMessage } from '../types';

interface ChatState {
  // 채팅 패널 열림 상태
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;

  // 현재 세션 메시지 목록
  messages: ChatMessage[];
  addUserMessage: (content: string) => void;
  /** 스트리밍 중인 assistant 메시지에 글자를 하나씩 추가 */
  appendToken: (token: string) => void;
  /** 스트리밍 완료 → streamingContent를 messages에 확정 추가 */
  finalizeAssistantMessage: () => void;
  clearMessages: () => void;

  // 스트리밍 상태
  isStreaming: boolean;
  streamingContent: string;  // 현재 실시간 누적 중인 텍스트
  setIsStreaming: (v: boolean) => void;
}

let messageIdCounter = 1;

export const useChatStore = create<ChatState>((set, get) => ({
  isChatOpen: false,
  openChat: () => set({ isChatOpen: true }),
  closeChat: () => set({ isChatOpen: false }),

  messages: [],
  isStreaming: false,
  streamingContent: '',

  addUserMessage: (content) => {
    const msg: ChatMessage = {
      id: `msg-${messageIdCounter++}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ messages: [...state.messages, msg] }));
  },

  appendToken: (token) => {
    // streamingContent에 글자를 누적 → ChatMessage 컴포넌트가 실시간 렌더링
    set((state) => ({ streamingContent: state.streamingContent + token }));
  },

  finalizeAssistantMessage: () => {
    const { streamingContent } = get();
    if (!streamingContent) return;

    const msg: ChatMessage = {
      id: `msg-${messageIdCounter++}`,
      role: 'assistant',
      content: streamingContent,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, msg],
      streamingContent: '',  // 스트리밍 버퍼 초기화
      isStreaming: false,
    }));
  },

  clearMessages: () =>
    set({ messages: [], streamingContent: '', isStreaming: false }),

  setIsStreaming: (v) => set({ isStreaming: v }),
}));
