// ============================================================
// 기업 공시 요약 컴포넌트
// - CompanyPage: 기업 공시 결론 요약 + 추가 공시 목록 표시
// - ChatHistoryPage: 당시 저장된 요약 스냅샷을 읽기전용으로 표시
// - isReadOnly=true 시 제목 스타일을 살짝 다르게 처리 (참고용임을 표시)
// ============================================================

import type { CompanySummary as CompanySummaryType } from '../types';

interface CompanySummaryProps {
  data: CompanySummaryType;
  isReadOnly?: boolean;  // ChatHistoryPage에서 쓸 때 true
}

export default function CompanySummary({
  data,
  isReadOnly = false,
}: CompanySummaryProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
      {/* 섹션 헤더 */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-800">
          {isReadOnly ? '당시 공시 요약 (참고용)' : '공시 결론 요약'}
        </h2>
        <span className="text-xs text-slate-400">
          {new Date(data.updatedAt).toLocaleDateString('ko-KR')} 기준
        </span>
      </div>

      {/* 요약 텍스트 */}
      <div
        className={`
          rounded-lg p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line
          ${isReadOnly ? 'bg-slate-50' : 'bg-green-50 border border-green-100'}
        `}
      >
        {data.summaryText}
      </div>

      {/* 추가 공시 목록 */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          추가 공시
        </h3>
        <ul className="space-y-2">
          {data.recentDisclosures.map((d) => (
            <li
              key={d.id}
              className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors"
            >
              {/* 공시 유형 배지 */}
              <span className="flex-shrink-0 mt-0.5 px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded font-medium">
                {d.type}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-700 truncate">{d.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">{d.date}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
