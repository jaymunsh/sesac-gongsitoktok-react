// ─── 공통 ─────────────────────────────────────────────────────

export interface ApiError {
  code: string;
  message: string;
  details?: string;
}

// ─── 인증 ─────────────────────────────────────────────────────

export interface LoginRequest {
  userId: string;
  password: string;
}

export interface SignupRequest {
  userId: string;
  password: string;
  nickname: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface SignupResponse {
  userSeq: number;
  userId: string;
  nickname: string;
  createdAt: string;
}

export interface UserMe {
  userSeq: number;
  userId: string;
  nickname: string;
  createdAt: string;
}

// ─── 기업 ─────────────────────────────────────────────────────

/** 기업 목록 아이템 (GET /api/v1/companies) */
export interface CompanyListItem {
  corpCode: string;   // DART 고유 8자리 기업코드
  corpName: string;
  logoUrl?: string;
}

/** 기업 상세 + 요약 (GET /api/v1/companies/{corpCode}) */
export interface CompanyDetail {
  corpCode: string;
  corpName: string;
  logoUrl?: string;
  summaryContent: string;
}

// ─── 채팅 ─────────────────────────────────────────────────────

export interface MacroSnapshot {
  gdpGrowth: number | null;
  cpi: number | null;
  unemploymentRate: number | null;
  baseRate: number | null;
  exchangeRateKrwUsd: number | null;
}

/** FastAPI 답변 신뢰도 검증 (백엔드 FastApiVerification 와 1:1) */
export interface Verification {
  verdict: 'pass' | 'partial' | 'fail';
  /** 근거 결합도 0.0~1.0 — UI 라벨은 "정확도" 로 노출 */
  groundedScore: number | null;
}

/** POST /api/v1/chat/ask, /continue 응답 */
export interface ChatResponse {
  roomId: number;
  question: string;
  answer: string;
  sourceContent: string | null;
  macroSnapshot: MacroSnapshot | null;
  verification: Verification | null;
  outOfScope: boolean;
  detectedCompany: string | null;
  needsClarification: boolean;
  error: string | null;
}

/** GET /api/v1/chat/room/{roomId}/messages 응답 아이템 (백엔드 ChatMessagesResponse.Item 매핑) */
export interface ChatTimeline {
  question: string;
  answer: string;
  sourceContent: string | null;
  /** 거시 스냅샷은 백엔드에서 JSON 문자열로 직렬화되어 내려옴 (Q&A 시점 그대로 동결 보관) */
  macroSnapshot: string | null;
  /** 답변 신뢰도 0.0~1.0 (nullable). 출처 모달의 "정확도" 뱃지에 사용 */
  groundedScore: number | null;
  createdAt: string;
}

/** GET /api/v1/chat/room/{roomId}/messages 응답 envelope */
export interface ChatMessagesResponse {
  roomId: number;
  corpCode: string;
  corpName: string;
  messages: ChatTimeline[];
}

/** GET /api/v1/chat/rooms 응답 아이템 (v2 마이페이지 — 만료된 방만 반환) */
export interface ChatRoomListItem {
  roomId: number;
  /** 최초 질문 첫 20자 슬라이싱 — 카드 본문 표시 */
  roomTitle: string;
  corpCode: string;
  corpName: string;
  /** 방 생성 시각 — 날짜별 그룹화 키 */
  createdAt: string;
  /** 마지막 활동 시각 — 카드 우측 시간 표시 */
  lastActiveAt: string;
  /** 세션 종료(만료) 시각 */
  closedAt: string;
}

/** UI 전용: ChatPanel 실시간 렌더링용 (서버 타입과 별개) */
export interface UIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}
