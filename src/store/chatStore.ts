import { create } from 'zustand';
import type { UIChatMessage } from '../types';

interface ChatState {
  isChatOpen: boolean;
  openChat: () => void;
  closeChat: () => void;

  messages: UIChatMessage[];
  addMessage: (msg: UIChatMessage) => void;
  clearMessages: () => void;

  isLoading: boolean;
  setIsLoading: (v: boolean) => void;

  currentRoomId: number | null;
  setCurrentRoomId: (id: number | null) => void;
}

let msgIdCounter = 1;

export const useChatStore = create<ChatState>((set) => ({
  isChatOpen: false,
  openChat: () => set({ isChatOpen: true }),
  closeChat: () => set({ isChatOpen: false }),

  messages: [],
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  clearMessages: () => set({ messages: [], currentRoomId: null }),

  isLoading: false,
  setIsLoading: (v) => set({ isLoading: v }),

  currentRoomId: null,
  setCurrentRoomId: (id) => set({ currentRoomId: id }),
}));

export function newUserMessage(content: string): UIChatMessage {
  return { id: `msg-${msgIdCounter++}`, role: 'user', content };
}

export function newAssistantMessage(content: string): UIChatMessage {
  return { id: `msg-${msgIdCounter++}`, role: 'assistant', content };
}
