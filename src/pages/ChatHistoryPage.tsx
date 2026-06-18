// ============================================================
// 채팅 히스토리 상세 페이지 (읽기 전용)
// - URL: /mypage/session/:sessionId
// - 왼쪽: 기업 헤더 + 공시 요약 스냅샷
// - 오른쪽: 저장된 채팅 메시지 (읽기 전용, 입력창 없음)
// - 오른쪽 패널 헤더: 확장/축소 버튼 + 닫기(X) 버튼
// ============================================================

import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import CompanySummary from '../components/CompanySummary';
import { ChatMessageBubble } from '../components/ChatMessage';
import { getChatSession } from '../services/chat';

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function ChatHistoryPage() {
  const { sessionId = '' } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: session, isLoading, isError } = useQuery({
    queryKey: ['chatSession', sessionId],
    queryFn: () => getChatSession(sessionId),
    enabled: !!sessionId,
  });

  if (isLoading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 bg-green-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </main>
    );
  }

  if (isError || !session) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-500">세션을 불러오지 못했습니다.</p>
        <button
          onClick={() => navigate('/mypage')}
          className="px-4 py-2 bg-green-700 text-white rounded-lg text-sm"
        >
          마이페이지로 돌아가기
        </button>
      </main>
    );
  }

  /* 우측 패널 공통 — 일반 모드 & 전체화면 모드에서 공유 */
  const ChatPanel = (
    <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* 패널 헤더 */}
      <div className="flex items-center justify-between px-4 py-3 bg-green-700">
        <div>
          <p className="text-xs text-green-200">대화 기록</p>
          <p className="text-sm font-bold text-white">{session.companyName} 채팅</p>
        </div>

        {/* 확장/축소 + 닫기 버튼 */}
        <div className="flex items-center gap-1">
          {/* 확장/축소 버튼 */}
          <button
            onClick={() => setIsExpanded((v) => !v)}
            className="w-8 h-8 flex items-center justify-center text-green-200 hover:text-white hover:bg-green-600 rounded-full transition-colors"
            aria-label={isExpanded ? '창 축소' : '전체화면'}
          >
            {isExpanded ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9 3.75 3.75M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25M9 15H4.5M9 15v4.5M9 15l-5.25 5.25" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
              </svg>
            )}
          </button>

          {/* 닫기(X) 버튼 → 마이페이지로 이동 */}
          <button
            onClick={() => navigate('/mypage')}
            className="w-8 h-8 flex items-center justify-center text-green-200 hover:text-white hover:bg-green-600 rounded-full transition-colors"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>
      </div>

      {/* 메시지 목록 */}
      <div className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar bg-slate-50">
        {session.messages.map((msg) => (
          <ChatMessageBubble key={msg.id} message={msg} />
        ))}
      </div>
    </div>
  );

  return (
    <main className="flex-1 bg-slate-50">
      {/* 전체화면 모드 */}
      {isExpanded && (
        <div className="fixed inset-0 z-50 flex flex-col p-4 bg-white">
          {ChatPanel}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* 상단 네비게이션 */}
        <div className="flex items-center gap-2 mb-6 text-sm">
          <button
            onClick={() => navigate('/mypage')}
            className="text-slate-400 hover:text-green-700 transition-colors"
          >
            ← 마이페이지
          </button>
          <span className="text-slate-300">/</span>
          <span className="text-slate-600 font-medium">{session.companyName}</span>
          <span className="text-slate-300">/</span>
          <span className="text-slate-400 text-xs">{formatDate(session.createdAt)}</span>
        </div>

        {/* 메인 레이아웃: 왼쪽(요약) + 오른쪽(채팅) */}
        <div className="flex flex-col lg:flex-row gap-6">

          {/* 왼쪽: 기업명 + 당시 요약 스냅샷 */}
          <div className="w-full lg:w-[55%] space-y-4">
            <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm">
                  {session.companyName.slice(0, 2)}
                </div>
                <span className="font-bold text-slate-800">{session.companyName}</span>
              </div>
              <span className="text-xs text-slate-400">
                {formatDate(session.createdAt)}
              </span>
            </div>

            <CompanySummary
              data={session.companySummarySnapshot}
              isReadOnly={true}
            />
          </div>

          {/* 오른쪽: 채팅 메시지 목록 */}
          <div className="w-full lg:flex-1" style={{ minHeight: '400px' }}>
            {ChatPanel}
          </div>
        </div>
      </div>
    </main>
  );
}
