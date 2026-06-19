// ============================================================
// 메인 페이지
// - 10개 기업 로고+이름 5×2 그리드 표시
// - TanStack Query로 기업 목록 fetch (현재는 mock)
// - 로딩: 스켈레톤 카드, 에러: 재시도 버튼
// ============================================================

import { useQuery } from '@tanstack/react-query';
import CompanyCard from '../components/CompanyCard';
import ExchangeRateChart from '../components/ExchangeRateChart';
import { getMainCompanies, getCompanyCount } from '../services/company';

export default function MainPage() {
  const { data: companies, isLoading, isError, refetch } = useQuery({
    queryKey: ['companies'],
    queryFn: getMainCompanies,
    staleTime: 1000 * 60 * 10,  // 10분간 캐시 유지
  });

  const { data: countData } = useQuery({ queryKey: ['companyCount'], queryFn: getCompanyCount });

  return (
    <main className="flex-1 bg-white">
      {/* 페이지 헤더 영역 */}
      <section className="bg-gradient-to-br from-green-700 to-green-900 py-5 px-4 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
          공시 톡톡
        </h1>
        <p className="text-green-200 text-sm">
          {countData?.count ?? 0}대 기업의 공시 자료를 AI로 빠르게 파악하세요
        </p>
      </section>

      {/* 환율 그래프 */}
      <ExchangeRateChart />

      {/* 기업 그리드 */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-6">
          주요 공시 기업
        </h2>

        {/* 로딩 상태: 스켈레톤 */}
        {isLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="h-36 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </div>
        )}

        {/* 에러 상태 */}
        {isError && (
          <div className="text-center py-12">
            <p className="text-slate-500 mb-4">기업 목록을 불러오지 못했습니다.</p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-green-700 text-white rounded-lg text-sm hover:bg-green-800"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* 정상 상태: 5×2 그리드 */}
        {companies && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {companies.map((company) => (
              <CompanyCard key={company.corpCode} company={company} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
