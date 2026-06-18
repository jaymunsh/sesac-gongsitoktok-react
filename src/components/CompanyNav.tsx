// ============================================================
// 기업 상세 페이지 상단 네비게이션 바
// - 헤더 바로 아래에 고정 위치 (sticky)
// - 10개 기업을 가로로 나열
// - 현재 선택된 기업 = 초록 강조 + 하단 보더
// - 클릭 시 해당 기업 페이지로 라우팅
// - 모바일: 가로 스크롤
// ============================================================

import { useNavigate } from 'react-router-dom';
import { MOCK_COMPANIES } from '../mocks/mockData';

interface CompanyNavProps {
  activeCompanyId: string;
}

export default function CompanyNav({ activeCompanyId }: CompanyNavProps) {
  const navigate = useNavigate();

  return (
    <nav className="sticky top-16 z-40 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 가로 스크롤 (모바일 대응) */}
        <div className="flex overflow-x-auto scrollbar-hide gap-1 py-1">
          {MOCK_COMPANIES.map((company) => {
            const isActive = company.id === activeCompanyId;
            return (
              <button
                key={company.id}
                onClick={() => navigate(`/company/${company.id}`)}
                className={`
                  flex-shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap
                  border-b-2 transition-colors duration-150
                  ${
                    isActive
                      ? 'border-green-600 text-green-700 bg-green-50'
                      : 'border-transparent text-slate-600 hover:text-green-700 hover:bg-green-50'
                  }
                `}
              >
                {company.name}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
