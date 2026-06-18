// ============================================================
// 기업 관련 API 함수
// - getCompanies: 메인 그리드용 기업 목록
// - getCompanySummary: 기업 상세 페이지 공시 요약
// ============================================================

import type { Company, CompanySummary } from '../types';
import { MOCK_COMPANIES, getMockSummary } from '../mocks/mockData';

const MOCK_DELAY = 500;

/** 전체 기업 목록 조회 (메인 페이지 그리드) */
export async function getCompanies(): Promise<Company[]> {
  // TODO: 실제 API 연동 시 아래 주석 해제
  // const { data } = await api.get<Company[]>('/companies');
  // return data;

  await new Promise((r) => setTimeout(r, MOCK_DELAY));
  return MOCK_COMPANIES;
}

/** 특정 기업 공시 요약 조회 (CompanyPage 메인 영역) */
export async function getCompanySummary(companyId: string): Promise<CompanySummary> {
  // TODO: 실제 API 연동 시 아래 주석 해제
  // const { data } = await api.get<CompanySummary>(`/companies/${companyId}/summary`);
  // return data;

  await new Promise((r) => setTimeout(r, MOCK_DELAY));
  return getMockSummary(companyId);
}
