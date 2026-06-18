// ============================================================
// 채팅 관련 API 함수
//
// [SSE 스트리밍 흐름 설명]
// 1. 사용자 메시지 전송 → POST /api/chat/stream
// 2. 서버가 text/event-stream 헤더로 응답
// 3. 프론트는 response.body(ReadableStream)를 reader로 읽음
// 4. 각 청크를 UTF-8 디코딩 → "data: {...}\n\n" 파싱
// 5. type별 처리:
//    - "token" → onToken 콜백으로 글자 누적
//    - "done"  → onDone 콜백으로 종료 처리
//    - "error" → onError 콜백으로 에러 처리
// 6. AbortController로 스트리밍 도중 중단 가능
//
// [실제 API 교체 방법]
// streamChat 함수 내부의 mock 부분을 삭제하고
// fetch('/api/chat/stream', { ... signal }) 호출로 교체
// ============================================================

import type { ChatSession } from '../types';
import { MOCK_CHAT_SESSIONS } from '../mocks/mockData';

// SSE 스트리밍 파라미터 타입
interface StreamChatParams {
  companyId: string;
  question: string;
  /** 이전 대화 맥락 (멀티턴 대화에 필요) */
  history: { role: 'user' | 'assistant'; content: string }[];
  signal: AbortSignal;  // 중단 버튼 → AbortController.signal 전달
  onToken: (token: string) => void;  // 글자 하나씩 받을 때마다 호출
  onDone: (sessionId: string) => void;  // 스트리밍 완료 시 호출
  onError: (message: string) => void;   // 에러 발생 시 호출
}

/** SSE 스트리밍 채팅 요청
 *  실제 API: POST /api/chat/stream → text/event-stream 응답
 */
export async function streamChat(params: StreamChatParams): Promise<void> {
  const { companyId, question, signal, onToken, onDone, onError: _onError } = params;

  // ──────────────────────────────────────────────────────
  // TODO: 실제 API 연동 시 아래 MOCK 블록을 삭제하고
  //       fetch 블록의 주석을 해제하면 됨
  // ──────────────────────────────────────────────────────

  // [MOCK] 실제 SSE 스트리밍 시뮬레이션
  const mockAnswer =
    `${companyId} 기업의 최근 공시 내용을 바탕으로 답변드립니다.\n\n` +
    `질문하신 "${question}"에 대해, 최근 분기보고서에서 관련 내용을 확인했습니다. ` +
    `영업이익은 전년 동기 대비 18% 증가했으며, 주요 사업부의 성장이 두드러졌습니다. ` +
    `향후 실적 전망도 긍정적으로 기재되어 있습니다.`;

  const tokens = mockAnswer.split('');

  for (const token of tokens) {
    if (signal.aborted) return;
    await new Promise((r) => setTimeout(r, 30)); // 타이핑 속도 시뮬레이션
    onToken(token);
  }

  if (!signal.aborted) {
    onDone(`session-${Date.now()}`);
  }

  // ──────────────────────────────────────────────────────
  // [실제 API 코드 - 위 mock 삭제 후 이 부분 사용]
  // try {
  //   const response = await fetch('/api/chat/stream', {
  //     method: 'POST',
  //     headers: {
  //       'Content-Type': 'application/json',
  //       Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
  //     },
  //     body: JSON.stringify({ companyId, question, history: params.history }),
  //     signal,
  //   });
  //
  //   if (!response.ok) throw new Error('서버 응답 오류');
  //   if (!response.body) throw new Error('스트림 없음');
  //
  //   const reader = response.body.getReader();
  //   const decoder = new TextDecoder();
  //   let buffer = '';
  //
  //   while (true) {
  //     const { done, value } = await reader.read();
  //     if (done) break;
  //
  //     buffer += decoder.decode(value, { stream: true });
  //     const lines = buffer.split('\n');
  //     buffer = lines.pop() ?? '';  // 마지막 미완성 줄은 다음 청크와 합침
  //
  //     for (const line of lines) {
  //       if (!line.startsWith('data:')) continue;
  //       const raw = line.replace(/^data:\s*/, '');
  //       if (raw === '[DONE]') continue;
  //
  //       try {
  //         const event = JSON.parse(raw);
  //         if (event.type === 'token') onToken(event.content);
  //         else if (event.type === 'done') onDone(event.sessionId);
  //         else if (event.type === 'error') onError(event.message);
  //       } catch { /* 파싱 실패 청크는 무시 */ }
  //     }
  //   }
  // } catch (err) {
  //   if ((err as Error).name !== 'AbortError') {
  //     onError('채팅 연결에 실패했습니다.');
  //   }
  // }
}

/** 채팅 히스토리 목록 조회 (마이페이지 대시보드)
 *  page: 무한스크롤 페이지 번호, companyId: 필터 (없으면 전체)
 */
export async function getChatHistory(params: {
  page: number;
  companyId?: string;
}): Promise<{ sessions: ChatSession[]; hasNextPage: boolean }> {
  // TODO: 실제 API 연동 시 교체
  // const { data } = await api.get('/chat/history', { params });
  // return data;

  await new Promise((r) => setTimeout(r, 400));

  let sessions = [...MOCK_CHAT_SESSIONS];

  // 기업 필터 적용
  if (params.companyId) {
    sessions = sessions.filter((s) => s.companyId === params.companyId);
  }

  // 날짜 역순 정렬 (최신이 상단)
  sessions.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  // 페이지네이션 시뮬레이션 (페이지당 10개)
  const PAGE_SIZE = 10;
  const start = (params.page - 1) * PAGE_SIZE;
  const sliced = sessions.slice(start, start + PAGE_SIZE);

  return {
    sessions: sliced,
    hasNextPage: start + PAGE_SIZE < sessions.length,
  };
}

/** 특정 채팅 세션 상세 조회 (ChatHistoryPage) */
export async function getChatSession(sessionId: string): Promise<ChatSession> {
  // TODO: 실제 API 연동 시 교체
  // const { data } = await api.get<ChatSession>(`/chat/sessions/${sessionId}`);
  // return data;

  await new Promise((r) => setTimeout(r, 400));

  const session = MOCK_CHAT_SESSIONS.find((s) => s.sessionId === sessionId);
  if (!session) throw new Error('세션을 찾을 수 없습니다.');
  return session;
}
