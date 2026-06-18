// ============================================================
// 기업 상세 페이지
// - URL: /company/:companyId
// - 레이아웃:
//   ┌──────────────────────────┬────────────────┐
//   │  회사명/로고              │  ChatPanel     │
//   │  채팅 열기 버튼           │  (isChatOpen   │
//   ├──────────────────────────┤   시 표시)     │
//   │  CompanySummary          │                │
//   │  (공시 요약 + 추가공시)    │                │
//   └──────────────────────────┴────────────────┘
// - 채팅 버튼 클릭 → chatStore.openChat() → 오른쪽 패널 슬라이드인
// - 다른 기업 탭 클릭 → 라우팅 변경 → 채팅 자동 닫힘 + 메시지 초기화
// ============================================================

import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import CompanySummary from '../components/CompanySummary';
import ChatPanel from '../components/ChatPanel';
import { useChatStore } from '../store/chatStore';
import { getCompanySummary } from '../services/company';
import { MOCK_COMPANIES } from '../mocks/mockData';

export default function CompanyPage() {
  const { companyId = '' } = useParams<{ companyId: string }>();
  const { isChatOpen, openChat, closeChat, clearMessages } = useChatStore();

  /* 수정사항 반영: 확장 버튼 복원 — 전체화면 상태 추가 */
  const [isFullscreen, setIsFullscreen] = useState(false);

  const company = MOCK_COMPANIES.find((c) => c.id === companyId);

  // 기업 변경 시 채팅 닫고 메시지 초기화
  useEffect(() => {
    closeChat();
    clearMessages();
    setIsFullscreen(false);
  }, [companyId, closeChat, clearMessages]);

  // TanStack Query: 기업 공시 요약 fetch
  const { data: summary, isLoading } = useQuery({
    queryKey: ['companySummary', companyId],
    queryFn: () => getCompanySummary(companyId),
    enabled: !!companyId,
    staleTime: 1000 * 60 * 5,
  });

  const handleCloseChat = () => {
    closeChat();
    setIsFullscreen(false);
  };

  return (
    <div className="flex flex-col flex-1">
      {/* 수정사항 반영: 상단 기업 리스트 탭 삭제 — CompanyNav 제거 */}

      {/* 메인 콘텐츠 영역 */}
      <div className="flex flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">

        {/* 왼쪽: 기업 정보 + 공시 요약 */}
        <div className={`flex-1 min-w-0 space-y-5 transition-all duration-300`}>

          {/* 기업명 + 채팅 버튼 */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* 기업 이니셜 로고 */}
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm">
                {company?.name.slice(0, 2) ?? '??'}
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-800">
                  {company?.name ?? companyId}
                </h1>
                <p className="text-xs text-slate-400">{company?.sector}</p>
              </div>
            </div>

            {/* 채팅 열기/닫기 버튼 */}
            {!isChatOpen ? (
              <button
                onClick={openChat}
                className="flex items-center gap-2 px-4 py-2 bg-green-700 text-white text-sm font-medium rounded-lg hover:bg-green-800 transition-colors shadow-sm"
              >
                <span>💬</span>
                무엇이든 물어보세요
              </button>
            ) : (
              <button
                onClick={handleCloseChat}
                className="px-3 py-2 text-sm text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              >
                채팅 닫기
              </button>
            )}
          </div>

          {/* 공시 요약 */}
          {isLoading ? (
            <div className="space-y-3">
              <div className="h-6 w-40 bg-slate-100 rounded animate-pulse" />
              <div className="h-40 bg-slate-100 rounded-xl animate-pulse" />
              <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
            </div>
          ) : summary ? (
            <CompanySummary data={summary} />
          ) : null}
        </div>

        {/* 수정사항 반영: 패널 너비 확장 + 확장 버튼 복원
            - flex-[2] 로 전체 너비의 약 2/3 차지 (로그아웃 버튼 우측 끝에 맞춰 우측 정렬)
            - onFullscreen prop 추가하여 확장 버튼 복원 */}
        {isChatOpen && !isFullscreen && (
          <div
            className="hidden lg:flex flex-col flex-[2] min-w-0 rounded-xl overflow-hidden border border-slate-200 shadow-lg"
            style={{ height: 'calc(100vh - 10rem)' }}
          >
            <ChatPanel
              companyId={companyId}
              companyName={company?.name ?? companyId}
              onFullscreen={() => setIsFullscreen(true)}
              isFullscreen={false}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}

        {/* 수정사항 반영: 확장 버튼 복원 — 전체화면 모드 */}
        {isChatOpen && isFullscreen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-white">
            <ChatPanel
              companyId={companyId}
              companyName={company?.name ?? companyId}
              onFullscreen={() => setIsFullscreen(false)}
              isFullscreen={true}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}

        {/* 모바일: 채팅 패널을 풀스크린 오버레이로 표시 */}
        {isChatOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
            <ChatPanel
              companyId={companyId}
              companyName={company?.name ?? companyId}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}
      </div>
    </div>
  );
}
