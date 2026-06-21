import api, { chatApi } from './api';
import type {
  ChatResponse,
  ChatTimeline,
  ChatRoomListItem,
  ChatMessagesResponse,
  CloseRoomResponse,
  ActiveChatRoom,
} from '../types';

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
 * 특정 대화방 메시지 + 활성/만료 메타 조회.
 *
 * envelope 통째로 반환 — 호출 측이 isActive/lastActiveAt/closedAt + corpCode 검증을 모두 수행해야 하므로.
 * (이전엔 messages 만 추출했으나 URL roomId 진입 흐름이 envelope 전체를 필요로 함.)
 */
export async function getRoomMessages(roomId: number): Promise<ChatMessagesResponse> {
  const { data } = await api.get<ChatMessagesResponse>(
    `/api/v1/chat/room/${roomId}/messages`
  );
  return data;
}

/**
 * 대화방 명시적 종료 (멱등) — 헤더 "새 채팅 시작" 버튼이 사용.
 *
 * 이미 닫혀있는 방을 호출해도 200 + alreadyClosed=true. 호출 측은 응답 본문 검사 없이도 "이 방은 더 이상 활성이 아님" 가정 가능.
 */
export async function closeRoom(roomId: number): Promise<CloseRoomResponse> {
  const { data } = await api.post<CloseRoomResponse>(
    `/api/v1/chat/room/${roomId}/close`
  );
  return data;
}

/** ChatTimeline 만 필요한 호출처(예: MyPage) 를 위한 얇은 래퍼 */
export async function getRoomTimeline(roomId: number): Promise<ChatTimeline[]> {
  const env = await getRoomMessages(roomId);
  return env.messages ?? [];
}

/**
 * 동일 (user, corpCode) 활성 방 lookup — CompanyPage 마운트 + 윈도우 포커스 시점에 호출.
 *
 * 활성 방 없음(204 No Content) 또는 응답 body 가 없는 경우 null 반환. 호출 측은 null 이면 빈 패널 표시.
 * 기업 자체 없음(404) 은 호출 측이 throw 받아 처리.
 */
export async function getActiveRoom(corpCode: string): Promise<ActiveChatRoom | null> {
  const res = await api.get<ActiveChatRoom>(`/api/v1/chat/room/active`, {
    params: { corpCode },
    // 204 도 정상 응답으로 받기 위해 별도 처리 — axios 는 200~299 를 success 로 봄
  });
  if (res.status === 204) return null;
  // body 가 빈 객체로 들어오는 엣지케이스 방어
  return res.data && (res.data as ActiveChatRoom).roomId != null ? res.data : null;
}
