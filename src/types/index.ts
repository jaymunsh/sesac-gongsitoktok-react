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

/** ChatResponse.sources[] 항목 — 백엔드 FastApiSource 와 1:1 정합 */
export interface ChatSource {
  rceptNo: string;
  reportNm: string;
  rceptDt: string;
  sectionTitle: string;
  quote: string;
  /** 검색 관련도 점수 0.0~1.0 */
  score: number | null;
}

/**
 * POST /api/v1/chat/ask, /continue 응답 — 백엔드 `ChatResponse` record 와 1:1 정합.
 *
 * 백엔드는 실패를 항상 HTTP non-2xx 로 던지므로(`error` 필드는 Spring↔FastAPI 내부 경계 신호일 뿐
 * 브라우저 응답에는 포함되지 않음) 프론트는 onError 분기만 사용한다.
 */
export interface ChatResponse {
  roomId: number;
  /** FastAPI 가 분류한 의도 (예: dart_qa, smalltalk, out_of_scope) */
  intent: string | null;
  /** 답변 본문 — 백엔드 record 필드명 그대로 (NOT `answer`) */
  answerText: string;
  sourceContent: string | null;
  /** 백엔드에서 JSON 직렬화된 문자열로 내려옴 (Q&A 시점의 거시 스냅샷 동결) */
  macroSnapshot: string | null;
  sources: ChatSource[] | null;
  outOfScope: boolean;
  detectedCompany: string | null;
  needsClarification: boolean;
  verification: Verification | null;
  /** 서버측 마지막 활동 시각 (touch() 직후) — 프론트 세션 타이머가 (lastActiveAt + 30분 - now) 로 잔여 계산 */
  lastActiveAt: string;
}

/**
 * POST /api/v1/chat/room/{roomId}/close 응답 — 백엔드 `CloseRoomResponse` 와 1:1 정합.
 *
 * 멱등 — 이미 닫혀 있던 방을 다시 호출해도 200 + alreadyClosed=true 반환. closedAt 은 최초 종료 시각 유지.
 */
export interface CloseRoomResponse {
  roomId: number;
  closedAt: string;
  alreadyClosed: boolean;
}

/**
 * GET /api/v1/chat/room/active?corpCode=... 응답 — 백엔드 `ActiveChatRoomResponse` 와 1:1 정합.
 *
 * CompanyPage 마운트 시 호출. 활성 방 없으면 응답이 null (204 No Content 매핑).
 */
export interface ActiveChatRoom {
  roomId: number;
  corpCode: string;
  corpName: string;
  lastActiveAt: string;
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

/**
 * GET /api/v1/chat/room/{roomId}/messages 응답 envelope.
 *
 * 활성/만료 메타가 동봉되어 URL roomId 진입 시 ChatPanel 의 모드(정상/만료) 와 잔여 타이머를 한 호출로 결정 가능.
 */
export interface ChatMessagesResponse {
  roomId: number;
  corpCode: string;
  corpName: string;
  /** false 면 만료 또는 명시적 close 됨 → ChatPanel 만료 모드 진입 */
  isActive: boolean;
  /** 마지막 활동 시각 — 정상 모드일 때 세션 타이머의 reset 기준점 */
  lastActiveAt: string;
  /** 종료 시각 (isActive=true 면 null) */
  closedAt: string | null;
  messages: ChatTimeline[];
}

/** GET /api/v1/chat/rooms 응답 아이템 (v2 마이페이지 — 만료된 방만 반환) */
export interface ChatRoomListItem {
  roomId: number;
  /** 최초 질문 첫 20자 슬라이싱 — 카드 본문 표시 */
  roomTitle: string;
  corpCode: string;
  corpName: string;
  /** 기업 로고 URL (nullable — 등록 안 된 기업은 corpName 머리글자 fallback) */
  logoUrl: string | null;
  /** 방 생성 시각 — 날짜별 그룹화 키 */
  createdAt: string;
  /** 마지막 활동 시각 — 카드 우측 시간 표시 */
  lastActiveAt: string;
  /** 세션 종료(만료) 시각 */
  closedAt: string;
}

/**
 * UI 전용: ChatPanel 실시간 렌더링용 (서버 타입과 별개).
 *
 * assistant 메시지는 출처 모달 노출용으로 `sourceContent`/`groundedScore` 를 동봉할 수 있다.
 * user 메시지에서는 의미가 없으므로 항상 미설정.
 */
export interface UIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** assistant 답변의 인용 근거 본문 (FastAPI source_content). 없으면 ? 버튼 미표시 */
  sourceContent?: string | null;
  /** assistant 답변의 정확도 0.0~1.0. 모달 우측 하단 뱃지에 사용 */
  groundedScore?: number | null;
}
