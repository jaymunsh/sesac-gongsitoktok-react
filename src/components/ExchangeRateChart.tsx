// 환율 그래프 컴포넌트
// - frankfurter.app API (무료, API키 불필요, ECB 데이터)
// - USD/EUR/JPY/CNY → KRW 최근 30일 추이

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const CURRENCIES = [
  { code: 'USD', label: '달러', unit: 'USD/KRW', color: '#16a34a' },
  { code: 'EUR', label: '유로', unit: 'EUR/KRW', color: '#2563eb' },
  { code: 'JPY', label: '엔화', unit: '100JPY/KRW', color: '#dc2626' },
  { code: 'CNY', label: '위안', unit: 'CNY/KRW', color: '#d97706' },
];

// 영업일 기준 근사치 (1주≈5, 1개월≈22, 3개월≈66, 6개월≈132)
const PERIODS = [
  { key: '1w', label: '1주',   days: 5   },
  { key: '1m', label: '1개월', days: 22  },
  { key: '3m', label: '3개월', days: 66  },
  { key: '6m', label: '6개월', days: 132 },
] as const;

type PeriodKey = (typeof PERIODS)[number]['key'];

type RatePoint = { date: string; rate: number };

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function getStartDate() {
  // 종료일을 지정하지 않으면 API가 최신 가용 데이터까지 자동 반환
  // (시스템 날짜가 미래여도 실제 ECB 데이터 기준으로 동작)
  const start = new Date('2025-01-01'); // 고정 시작일: 2025년 1월
  return start.toISOString().split('T')[0];
}

async function fetchRates(currency: string): Promise<RatePoint[]> {
  const startDate = getStartDate();
  // Vite 프록시(/frankfurter) 경유 → CORS 우회 + 미래 날짜 문제 방지
  const { data } = await axios.get(
    `/frankfurter/${startDate}..?from=${currency}&to=KRW`
  );
  return Object.entries(data.rates)
    .map(([date, rates]) => ({
      date,
      rate: currency === 'JPY'
        ? +((rates as Record<string, number>).KRW * 100).toFixed(2)
        : +((rates as Record<string, number>).KRW).toFixed(2),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function CustomTooltip({ active, payload, label, unit }: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="text-slate-500 mb-0.5">{label}</p>
      <p className="font-semibold text-slate-800">
        {payload[0].value.toLocaleString()} <span className="text-xs text-slate-400">{unit}</span>
      </p>
    </div>
  );
}

export default function ExchangeRateChart() {
  const [activeCurrency, setActiveCurrency] = useState('USD');
  const [activePeriod, setActivePeriod] = useState<PeriodKey>('1m');
  const curr = CURRENCIES.find((c) => c.code === activeCurrency)!;
  const period = PERIODS.find((p) => p.key === activePeriod)!;

  const { data: rawData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['exchange-rate', activeCurrency],
    queryFn: () => fetchRates(activeCurrency),
    staleTime: 1000 * 60 * 30,
    retry: 1,
  });

  // 기간 토글에 따라 캐시된 데이터를 슬라이스 (재요청 없음)
  const data = useMemo(() => {
    if (!rawData) return undefined;
    return rawData.slice(-period.days);
  }, [rawData, period.days]);

  const latestRate = data?.[data.length - 1]?.rate;
  const prevRate = data?.[data.length - 2]?.rate;
  const change = latestRate && prevRate ? +(latestRate - prevRate).toFixed(2) : null;
  const changePct = change && prevRate ? +((change / prevRate) * 100).toFixed(2) : null;
  const isUp = (change ?? 0) > 0;

  const yMin = data ? Math.floor(Math.min(...data.map((d) => d.rate)) * 0.998) : undefined;
  const yMax = data ? Math.ceil(Math.max(...data.map((d) => d.rate)) * 1.002) : undefined;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-800">실시간 환율</h2>
            <p className="text-xs text-slate-400 mt-0.5">ECB 기준 · {period.label} 추이</p>
          </div>
          {/* 통화 탭 */}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                onClick={() => setActiveCurrency(c.code)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  activeCurrency === c.code
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* 현재 환율 요약 + 기간 토글 */}
        <div className="flex items-end justify-between gap-3 mb-5 flex-wrap">
          {data && latestRate ? (
            <div className="flex items-end gap-3">
              <span className="text-3xl font-bold text-slate-900">
                {latestRate.toLocaleString()}
              </span>
              <span className="text-sm text-slate-400 mb-1">{curr.unit}</span>
              {change !== null && changePct !== null && (
                <span className={`text-sm font-medium mb-1 ${isUp ? 'text-red-500' : 'text-blue-500'}`}>
                  {isUp ? '▲' : '▼'} {Math.abs(change)} ({Math.abs(changePct)}%)
                </span>
              )}
            </div>
          ) : <div />}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg ml-auto">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => setActivePeriod(p.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  activePeriod === p.key
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* 로딩 */}
        {isLoading && (
          <div className="h-52 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">환율 데이터 불러오는 중...</p>
            </div>
          </div>
        )}

        {/* 에러 */}
        {isError && (
          <div className="h-52 flex flex-col items-center justify-center gap-3">
            <p className="text-sm text-slate-400">환율 데이터를 불러오지 못했습니다.</p>
            {error instanceof Error && (
              <p className="text-xs text-slate-300">{error.message}</p>
            )}
            <button
              onClick={() => refetch()}
              className="px-3 py-1.5 text-xs text-green-700 border border-green-600 rounded-md hover:bg-green-50 transition-colors"
            >
              다시 시도
            </button>
          </div>
        )}

        {/* 그래프 */}
        {data && (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[yMin!, yMax!]}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => v.toLocaleString()}
                width={56}
              />
              <Tooltip content={<CustomTooltip unit={curr.unit} />} />
              <Line
                key={`${activeCurrency}-${activePeriod}`}
                type="monotone"
                dataKey="rate"
                stroke={curr.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                animationDuration={900}
                animationEasing="linear"
              />
            </LineChart>
          </ResponsiveContainer>
        )}

        <p className="text-right text-xs text-slate-300 mt-2">
          출처: frankfurter.app (ECB)
        </p>
      </div>
    </section>
  );
}
