// ============================================================
// 전체 앱에서 공통으로 사용하는 타입 정의
// 백엔드 API 응답 구조와 1:1 대응되도록 설계
// 나중에 API 교체할 때 이 파일의 타입만 맞추면 됨
// ============================================================

// ─── 기업 관련 타입 ───────────────────────────────────────

/** 기업 기본 정보 (메인 그리드 카드, 네비게이션 탭에 사용) */
export interface Company {
  id: string;          // URL 파라미터로 사용 (예: 'samsung')
  name: string;        // 표시 이름 (예: '삼성전자')
  logoUrl?: string;    // 로고 이미지 경로 (없으면 이니셜 표시)
  sector: string;      // 업종 (예: '반도체')
}

/** 기업 공시 요약 데이터 (CompanyPage 메인 영역에 표시) */
export interface CompanySummary {
  companyId: string;
  companyName: string;
  /** 최근 공시 결론 요약 (핵심 몇 줄) */
  summaryText: string;
  /** 추가 공시 목록 (날짜 + 제목 리스트) */
  recentDisclosures: Disclosure[];
  updatedAt: string;   // ISO 날짜 문자열
}

/** 개별 공시 항목 */
export interface Disclosure {
  id: string;
  title: string;
  date: string;        // 'YYYY-MM-DD'
  type: string;        // 예: '분기보고서', '주요사항보고'
}

// ─── 채팅 관련 타입 ───────────────────────────────────────

/** 채팅 메시지 하나 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

/** 채팅 세션 (마이페이지에 저장/표시되는 단위) */
export interface ChatSession {
  sessionId: string;
  companyId: string;
  companyName: string;
  /** 이 채팅을 시작할 때 보여준 기업 요약 스냅샷 (히스토리 페이지에서 같이 표시) */
  companySummarySnapshot: CompanySummary;
  messages: ChatMessage[];
  /** 채팅 전체 요약 한 줄 (마이페이지 리스트에서 preview로 표시) */
  summary: string;
  createdAt: string;
}

// ─── SSE 스트리밍 이벤트 타입 ─────────────────────────────

/** 백엔드 SSE에서 오는 이벤트 데이터 구조
 *
 *  token  → 글자 하나씩 append
 *  done   → 스트리밍 종료, sessionId 반환
 *  error  → 에러 메시지 표시
 */
export type SSEEvent =
  | { type: 'token'; content: string }
  | { type: 'done'; sessionId: string; summaryData?: CompanySummary }
  | { type: 'error'; message: string };

// ─── 인증 관련 타입 ───────────────────────────────────────

/** 로그인한 사용자 정보 */
export interface User {
  id: string;
  email: string;
  name: string;
}

/** 로그인 요청 body */
export interface LoginRequest {
  email: string;
  password: string;
}

/** 회원가입 요청 body */
export interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

/** 인증 API 응답 (토큰 + 유저 정보) */
export interface AuthResponse {
  accessToken: string;
  user: User;
}
