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

export interface Verification {
  verdict: 'pass' | 'partial' | 'fail';
  score: number;
  notes: string;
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

/** GET /api/v1/chat/room/{roomId}/messages 응답 아이템 */
export interface ChatTimeline {
  question: string;
  answer: string;
  sourceContent: string | null;
  macroSnapshot: MacroSnapshot | null;
  createdAt: string;
}

/** GET /api/v1/chat/rooms 응답 아이템 */
export interface ChatRoomListItem {
  roomId: number;
  corpCode: string;
  corpName: string;
  firstQuestion: string;
  createdAt: string;
  updatedAt: string;
}

/** UI 전용: ChatPanel 실시간 렌더링용 (서버 타입과 별개) */
export interface UIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}
