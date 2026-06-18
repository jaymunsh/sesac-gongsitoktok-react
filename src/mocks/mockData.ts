// ============================================================
// Mock 데이터 모음
// - 백엔드 없이 UI를 개발/확인하기 위한 더미 데이터
// - services/ 폴더의 각 함수가 이 데이터를 반환하도록 설정
// - 실제 API 연동 시 services/ 코드만 교체하면 됨
// ============================================================

import type { Company, CompanySummary, ChatSession } from '../types';

// ─── 10대 공시 기업 목록 ─────────────────────────────────

export const MOCK_COMPANIES: Company[] = [
  { id: 'samsung',    name: '삼성전자',        sector: '반도체·전자' },
  { id: 'skhynix',    name: 'SK하이닉스',      sector: '반도체' },
  { id: 'naver',      name: '네이버',          sector: 'IT·플랫폼' },
  { id: 'kakao',      name: '카카오',          sector: 'IT·플랫폼' },
  { id: 'hyundai',    name: '현대자동차',      sector: '자동차' },
  { id: 'lges',       name: 'LG에너지솔루션', sector: '배터리' },
  { id: 'celltrion',  name: '셀트리온',        sector: '바이오·제약' },
  { id: 'samsungbio', name: '삼성바이오로직스', sector: '바이오·CMO' },
  { id: 'posco',      name: '포스코홀딩스',    sector: '철강·소재' },
  { id: 'kia',        name: '기아',            sector: '자동차' },
];

// ─── 기업별 공시 요약 데이터 ─────────────────────────────

/** 특정 기업 ID의 요약 데이터를 반환하는 헬퍼 */
export const getMockSummary = (companyId: string): CompanySummary => {
  const company = MOCK_COMPANIES.find((c) => c.id === companyId);
  const name = company?.name ?? '알 수 없음';

  return {
    companyId,
    companyName: name,
    summaryText: `${name}의 최근 공시 결론 요약입니다.\n\n` +
      `2026년 1분기 영업이익은 전년 동기 대비 18% 증가한 12조 4천억 원을 기록했습니다. ` +
      `HBM3E 및 DDR5 고부가가치 제품 중심으로 수요가 확대되며 반도체 부문 실적이 견인했습니다. ` +
      `2분기에도 AI 서버 수요 강세가 지속될 것으로 전망합니다.`,
    recentDisclosures: [
      {
        id: `${companyId}-001`,
        title: '2026년 1분기 분기보고서',
        date: '2026-05-15',
        type: '분기보고서',
      },
      {
        id: `${companyId}-002`,
        title: '주요사항보고서(자기주식취득)',
        date: '2026-04-22',
        type: '주요사항보고',
      },
      {
        id: `${companyId}-003`,
        title: '임원·주요주주 특정증권 소유상황 보고',
        date: '2026-04-10',
        type: '소유상황보고',
      },
      {
        id: `${companyId}-004`,
        title: '2025년 사업보고서',
        date: '2026-03-31',
        type: '사업보고서',
      },
    ],
    updatedAt: '2026-06-16T09:00:00Z',
  };
};

// ─── 마이페이지용 채팅 히스토리 목 데이터 ───────────────

export const MOCK_CHAT_SESSIONS: ChatSession[] = [
  {
    sessionId: 'session-001',
    companyId: 'samsung',
    companyName: '삼성전자',
    companySummarySnapshot: getMockSummary('samsung'),
    summary: 'HBM3E 수요 전망과 2분기 실적 관련 질문',
    createdAt: '2026-06-13T14:30:00Z',
    messages: [
      {
        id: 'msg-001',
        role: 'user',
        content: 'HBM3E 수요 전망이 어떻게 되나요?',
        createdAt: '2026-06-13T14:30:10Z',
      },
      {
        id: 'msg-002',
        role: 'assistant',
        content: '삼성전자의 최근 공시에 따르면 HBM3E는 AI 서버 중심으로 수요가 급증하고 있습니다. 2026년 2분기에도 공급 확대 계획이 언급되어 있으며, NVIDIA 등 주요 고객사와의 공급 협의가 진행 중임을 시사했습니다.',
        createdAt: '2026-06-13T14:30:25Z',
      },
    ],
  },
  {
    sessionId: 'session-002',
    companyId: 'naver',
    companyName: '네이버',
    companySummarySnapshot: getMockSummary('naver'),
    summary: '네이버 클라우드 사업부 분사 계획 문의',
    createdAt: '2026-06-13T10:15:00Z',
    messages: [
      {
        id: 'msg-003',
        role: 'user',
        content: '클라우드 사업 분사 계획이 있나요?',
        createdAt: '2026-06-13T10:15:05Z',
      },
      {
        id: 'msg-004',
        role: 'assistant',
        content: '네이버의 최근 주요사항보고서에는 클라우드 사업부 분사에 관한 직접적인 언급은 없습니다. 다만 2026년 1분기 보고서에서 클라우드·AI 부문 독립 성장 전략을 강조하고 있어 향후 분리 가능성을 시장에서는 주목하고 있습니다.',
        createdAt: '2026-06-13T10:15:30Z',
      },
    ],
  },
  {
    sessionId: 'session-003',
    companyId: 'samsung',
    companyName: '삼성전자',
    companySummarySnapshot: getMockSummary('samsung'),
    summary: '자기주식 취득 목적 및 규모 확인',
    createdAt: '2026-06-01T09:00:00Z',
    messages: [
      {
        id: 'msg-005',
        role: 'user',
        content: '이번 자기주식 취득 규모가 얼마인가요?',
        createdAt: '2026-06-01T09:00:10Z',
      },
      {
        id: 'msg-006',
        role: 'assistant',
        content: '2026년 4월 22일 공시된 주요사항보고서에 따르면 자기주식 취득 규모는 약 3조 원이며, 목적은 주주가치 제고 및 임직원 성과 보상입니다. 취득 기간은 3개월로 명시되어 있습니다.',
        createdAt: '2026-06-01T09:00:40Z',
      },
    ],
  },
  {
    sessionId: 'session-004',
    companyId: 'hyundai',
    companyName: '현대자동차',
    companySummarySnapshot: getMockSummary('hyundai'),
    summary: '전기차 판매 목표 및 수익성 문의',
    createdAt: '2026-05-15T16:45:00Z',
    messages: [
      {
        id: 'msg-007',
        role: 'user',
        content: '올해 전기차 판매 목표가 어떻게 되나요?',
        createdAt: '2026-05-15T16:45:10Z',
      },
      {
        id: 'msg-008',
        role: 'assistant',
        content: '현대자동차의 2026년 1분기 분기보고서에 따르면 연간 전기차 판매 목표는 60만 대로 설정되어 있습니다. IONIQ 9 출시 효과와 북미 IRA 혜택 지속으로 수익성 개선이 기대된다고 기재되어 있습니다.',
        createdAt: '2026-05-15T16:45:50Z',
      },
    ],
  },
];
