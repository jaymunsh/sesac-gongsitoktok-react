import { create } from 'zustand';
import type { UIChatMessage } from '../types';

interface ChatState {
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;

  messages: UIChatMessage[];
  addMessage: (msg: UIChatMessage) => void;
  /** 메시지 배열만 비움 — currentRoomId 는 유지 (히스토리만 리프레시) */
  clearMessages: () => void;
  /** 특정 메시지 단건 제거 — 챗봇 에러 시 낙관적으로 추가했던 user 말풍선 롤백용 */
  removeMessage: (id: string) => void;

  isLoading: boolean;
  setIsLoading: (v: boolean) => void;

  currentRoomId: number | null;
  setCurrentRoomId: (id: number | null) => void;

  /** 메시지 + currentRoomId 동시 초기화 — URL 의 roomId 가 제거되거나 새 채팅 시작 시 호출 */
  resetSession: () => void;

  /** 서버 히스토리 일괄 주입 — URL roomId 진입 시 getRoomMessages 결과를 store 에 hydrate */
  hydrateRoom: (roomId: number, messages: UIChatMessage[]) => void;
}

let msgIdCounter = 1;

export const useChatStore = create<ChatState>((set) => ({
  isChatOpen: false,
  openChat: () => set({ isChatOpen: true }),
  closeChat: () => set({ isChatOpen: false }),

  messages: [],
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  clearMessages: () => set({ messages: [] }),
  removeMessage: (id) => set((state) => ({ messages: state.messages.filter((m) => m.id !== id) })),

  isLoading: false,
  setIsLoading: (v) => set({ isLoading: v }),

  currentRoomId: null,
  setCurrentRoomId: (id) => set({ currentRoomId: id }),

  resetSession: () => set({ messages: [], currentRoomId: null }),

  hydrateRoom: (roomId, messages) => set({ currentRoomId: roomId, messages }),
}));

export function newUserMessage(content: string, id?: string): UIChatMessage {
  return { id: id ?? `msg-${msgIdCounter++}`, role: 'user', content };
}

export function newAssistantMessage(
  content: string,
  opts?: { sourceContent?: string | null; groundedScore?: number | null; id?: string }
): UIChatMessage {
  return {
    id: opts?.id ?? `msg-${msgIdCounter++}`,
    role: 'assistant',
    content,
    sourceContent: opts?.sourceContent ?? null,
    groundedScore: opts?.groundedScore ?? null,
  };
}
