import type { CompanyDetail } from '../types';

interface CompanySummaryProps {
  data: CompanyDetail;
  isReadOnly?: boolean;
}

export default function CompanySummary({ data, isReadOnly = false }: CompanySummaryProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
      <h2 className="text-base font-bold text-slate-800">
        {isReadOnly ? '당시 공시 요약 (참고용)' : '공시 결론 요약'}
      </h2>
      <div
        className={`
          rounded-lg p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line
          ${isReadOnly ? 'bg-slate-50' : 'bg-green-50 border border-green-100'}
        `}
      >
        {data.summaryContent}
      </div>
    </div>
  );
}
