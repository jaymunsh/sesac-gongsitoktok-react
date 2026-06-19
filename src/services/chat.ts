import api from './api';
import type { ChatResponse, ChatTimeline, ChatRoomListItem } from '../types';

/** 첫 질문 → 새 대화방 생성 + 답변 반환 */
export async function ask(body: {
  corpCode: string;
  question: string;
}): Promise<ChatResponse> {
  const { data } = await api.post<ChatResponse>('/api/v1/chat/ask', body);
  return data;
}

/** 후속 질문 → 기존 대화방에 이어서 */
export async function continueChat(
  roomId: number,
  question: string
): Promise<ChatResponse> {
  const { data } = await api.post<ChatResponse>(
    `/api/v1/chat/room/${roomId}/continue`,
    { question }
  );
  return data;
}

/** 내 대화방 목록 조회 (마이페이지) */
export async function listRooms(): Promise<ChatRoomListItem[]> {
  const { data } = await api.get<ChatRoomListItem[]>('/api/v1/chat/rooms');
  return data;
}

/** 특정 대화방 전체 메시지 조회 (히스토리 읽기 전용) */
export async function getRoomMessages(roomId: number): Promise<ChatTimeline[]> {
  const { data } = await api.get<ChatTimeline[]>(
    `/api/v1/chat/room/${roomId}/messages`
  );
  return data;
}
