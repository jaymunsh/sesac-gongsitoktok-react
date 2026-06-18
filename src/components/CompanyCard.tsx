// ============================================================
// 메인 페이지 기업 그리드 카드
// - 기업 로고(이니셜 폴백) + 기업명 표시
// - 클릭 시 /company/:id 로 라우팅
// - hover 시 초록 테두리 + 살짝 올라오는 효과
// ============================================================

import { useNavigate } from 'react-router-dom';
import type { Company } from '../types';

// 기업별 배경 색상 (로고 없을 때 이니셜 배경으로 사용)
const SECTOR_COLORS: Record<string, string> = {
  '반도체·전자': 'bg-blue-100 text-blue-700',
  '반도체':      'bg-blue-100 text-blue-700',
  'IT·플랫폼':  'bg-purple-100 text-purple-700',
  '자동차':      'bg-orange-100 text-orange-700',
  '배터리':      'bg-green-100 text-green-700',
  '바이오·제약': 'bg-red-100 text-red-700',
  '바이오·CMO':  'bg-red-100 text-red-700',
  '철강·소재':   'bg-slate-100 text-slate-700',
};

interface CompanyCardProps {
  company: Company;
}

export default function CompanyCard({ company }: CompanyCardProps) {
  const navigate = useNavigate();
  const colorClass =
    SECTOR_COLORS[company.sector] ?? 'bg-green-100 text-green-700';

  // 이니셜: 한국 기업명에서 앞 두 글자
  const initials = company.name.slice(0, 2);

  return (
    <button
      onClick={() => navigate(`/company/${company.id}`)}
      className="
        flex flex-col items-center gap-3 p-6
        bg-white border border-slate-200 rounded-xl
        hover:border-green-500 hover:shadow-md hover:-translate-y-0.5
        transition-all duration-200 cursor-pointer w-full
      "
    >
      {/* 로고 영역: logoUrl 있으면 이미지, 없으면 이니셜 */}
      <div
        className={`
          w-16 h-16 rounded-xl flex items-center justify-center
          text-xl font-bold ${colorClass}
        `}
      >
        {company.logoUrl ? (
          <img
            src={company.logoUrl}
            alt={company.name}
            className="w-full h-full object-contain rounded-xl"
          />
        ) : (
          initials
        )}
      </div>

      {/* 기업명 */}
      <span className="text-sm font-semibold text-slate-700 text-center leading-tight">
        {company.name}
      </span>

      {/* 업종 배지 */}
      <span className="text-xs text-slate-400">{company.sector}</span>
    </button>
  );
}
