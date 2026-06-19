import api, { chatApi } from './api';
import type { ChatResponse, ChatTimeline, ChatRoomListItem, ChatMessagesResponse } from '../types';

/**
 * 첫 질문 → 새 대화방 생성 + 답변 반환.
 * `chatApi` 인스턴스 사용 — 95초 timeout, 페이지 이동 자동화 X (호출 측이 토스트/모달로 처리).
 */
export async function ask(body: {
  corpCode: string;
  question: string;
}): Promise<ChatResponse> {
  const { data } = await chatApi.post<ChatResponse>('/api/v1/chat/ask', body);
  return data;
}

/**
 * 후속 질문 → 기존 대화방에 이어서.
 * `chatApi` 인스턴스 사용 — 정책은 {@link ask} 와 동일.
 */
export async function continueChat(
  roomId: number,
  question: string
): Promise<ChatResponse> {
  const { data } = await chatApi.post<ChatResponse>(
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

/**
 * 특정 대화방 전체 메시지 조회 (히스토리 읽기 전용).
 *
 * 백엔드는 {@link ChatMessagesResponse} envelope 로 내려주므로 messages 만 추출해서 반환.
 * (envelope 의 roomId/corpCode/corpName 은 현재 UI 에서 사용처 없음 — 추후 헤더 노출 시 별도 함수로 분리.)
 */
export async function getRoomMessages(roomId: number): Promise<ChatTimeline[]> {
  const { data } = await api.get<ChatMessagesResponse>(
    `/api/v1/chat/room/${roomId}/messages`
  );
  return data.messages ?? [];
}
