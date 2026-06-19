import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import CompanySummary from '../components/CompanySummary';
import ChatPanel from '../components/ChatPanel';
import { useChatStore } from '../store/chatStore';
import { getCompanyDetail } from '../services/company';

export default function CompanyPage() {
  const { corpCode = '' } = useParams<{ corpCode: string }>();
  const { isChatOpen, openChat, closeChat, clearMessages } = useChatStore();
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 기업 변경 시 채팅 닫고 메시지 초기화
  useEffect(() => {
    closeChat();
    clearMessages();
    setIsFullscreen(false);
  }, [corpCode, closeChat, clearMessages]);

  const { data: detail, isLoading } = useQuery({
    queryKey: ['companyDetail', corpCode],
    queryFn: () => getCompanyDetail(corpCode),
    enabled: !!corpCode,
    staleTime: 1000 * 60 * 5,
  });

  const handleCloseChat = () => {
    closeChat();
    setIsFullscreen(false);
  };

  const corpName = detail?.corpName ?? corpCode;

  return (
    <div className="flex flex-col flex-1">
      <div className="flex flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">

        {/* 왼쪽: 기업 정보 + 공시 요약 */}
        <div className="flex-1 min-w-0 space-y-5 transition-all duration-300">

          {/* 기업명 + 채팅 버튼 */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-700 font-bold text-sm">
                {detail?.logoUrl
                  ? <img src={detail.logoUrl} alt={corpName} className="w-full h-full object-contain rounded-lg" />
                  : corpName.slice(0, 2)
                }
              </div>
              <h1 className="text-xl font-bold text-slate-800">{corpName}</h1>
            </div>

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
            </div>
          ) : detail ? (
            <CompanySummary data={detail} />
          ) : null}
        </div>

        {/* 채팅 패널 — 데스크탑 사이드 패널 */}
        {isChatOpen && !isFullscreen && (
          <div
            className="hidden lg:flex flex-col flex-[2] min-w-0 rounded-xl overflow-hidden border border-slate-200 shadow-lg"
            style={{ height: 'calc(100vh - 10rem)' }}
          >
            <ChatPanel
              corpCode={corpCode}
              companyName={corpName}
              onFullscreen={() => setIsFullscreen(true)}
              isFullscreen={false}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}

        {/* 전체화면 모드 */}
        {isChatOpen && isFullscreen && (
          <div className="fixed inset-0 z-50 flex flex-col bg-white">
            <ChatPanel
              corpCode={corpCode}
              companyName={corpName}
              onFullscreen={() => setIsFullscreen(false)}
              isFullscreen={true}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}

        {/* 모바일: 풀스크린 오버레이 */}
        {isChatOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
            <ChatPanel
              corpCode={corpCode}
              companyName={corpName}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}
      </div>
    </div>
  );
}
