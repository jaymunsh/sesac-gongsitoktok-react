import api from './api';
import type { CompanyListItem, CompanyDetail } from '../types';

/** 기업 활성화 수 조회 (메인 페이지 카운트) */
export async function getCompanyCount(): Promise<{ count: number }> {
  const { data } = await api.get<{ count: number }>('/api/v1/companies/count');
  return data;
}

/** 메인페이지 노출 기업 목록 */
export async function getMainCompanies(): Promise<CompanyListItem[]> {
  const { data } = await api.get<CompanyListItem[]>('/api/v1/companies/main');
  return data;
}

/** 기업 목록 조회 (메인 페이지 그리드) */
export async function getCompanies(): Promise<CompanyListItem[]> {
  const { data } = await api.get<CompanyListItem[]>('/api/v1/companies');
  return data;
}

/** 기업 상세 + 공시 요약 조회 */
export async function getCompanyDetail(corpCode: string): Promise<CompanyDetail> {
  const { data } = await api.get<CompanyDetail>(`/api/v1/companies/${corpCode}`);
  return data;
}
