import { useNavigate } from 'react-router-dom';
import type { CompanyListItem } from '../types';

interface CompanyCardProps {
  company: CompanyListItem;
}

export default function CompanyCard({ company }: CompanyCardProps) {
  const navigate = useNavigate();
  const initials = company.corpName.slice(0, 2);

  return (
    <button
      onClick={() => navigate(`/company/${company.corpCode}`)}
      className="
        flex flex-col items-center gap-3 p-6
        bg-white border border-slate-200 rounded-xl
        hover:border-green-500 hover:shadow-md hover:-translate-y-0.5
        transition-all duration-200 cursor-pointer w-full
      "
    >
      <div className="w-16 h-16 rounded-xl flex items-center justify-center bg-green-100 text-green-700 text-xl font-bold">
        {company.logoUrl ? (
          <img
            src={company.logoUrl}
            alt={company.corpName}
            className="w-full h-full object-contain rounded-xl"
          />
        ) : (
          initials
        )}
      </div>
      <span className="text-sm font-semibold text-slate-700 text-center leading-tight">
        {company.corpName}
      </span>
    </button>
  );
}
