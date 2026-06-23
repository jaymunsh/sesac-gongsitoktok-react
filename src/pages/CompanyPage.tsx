import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import CompanySummary from '../components/CompanySummary';
import ChatPanel from '../components/ChatPanel';
import LoginRequiredModal from '../components/LoginRequiredModal';
import { useChatStore, newUserMessage, newAssistantMessage } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';
import { getCompanyDetail } from '../services/company';
import { getActiveRoom, getRoomMessages } from '../services/chat';
import type { UIChatMessage, ChatTimeline } from '../types';

/**
 * 백엔드 Q&A 타임라인을 ChatPanel 의 UIChatMessage 배열로 평탄화.
 *
 * 한 turn = (question, answer) 두 메시지. assistant 메시지에 sourceContent/groundedScore 동봉.
 */
function timelineToMessages(timeline: ChatTimeline[]): UIChatMessage[] {
  return timeline.flatMap((t, i) => [
    newUserMessage(t.question, `hist-u-${i}`),
    newAssistantMessage(t.answer, {
      sourceContent: t.sourceContent,
      groundedScore: t.groundedScore,
      id: `hist-a-${i}`,
    }),
  ]);
}

export default function CompanyPage() {
  const { corpCode = '' } = useParams<{ corpCode: string }>();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  // 인증 게이트 — CompanyPage 는 ProtectedRoute 밖에 있어 비로그인 사용자도 진입 가능하지만,
  // 채팅 관련 호출은 인증 복원이 끝나고 + 로그인 확정된 시점에만 발사. [022] 참조.
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const isAuthChecked = useAuthStore((s) => s.isAuthChecked);
  const chatAuthReady = isAuthChecked && isLoggedIn;

  // 비로그인 사용자의 챗봇 진입 차단 — "무엇이든 물어보세요" 클릭 시 모달 표시
  const [showLoginRequired, setShowLoginRequired] = useState(false);
  const handleOpenChatClick = useCallback(() => {
    if (!isLoggedIn) {
      setShowLoginRequired(true);
      return;
    }
    openChat();
  }, [isLoggedIn]);  // eslint-disable-line react-hooks/exhaustive-deps

  const {
    isChatOpen,
    openChat,
    closeChat,
    resetSession,
    hydrateRoom,
  } = useChatStore();
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ChatPanel 로 전달할 초기 lastActiveAt + 만료 모드 플래그
  const [initialLastActiveAt, setInitialLastActiveAt] = useState<string | null>(null);
  const [isExpiredMode, setIsExpiredMode] = useState(false);

  // corpCode 가 바뀌거나 페이지에 새로 진입할 때마다 무조건 세션 리셋.
  //
  // 과거에는 useRef 로 "이전 corpCode 와 다를 때만 reset" 으로 최적화했지만,
  // useRef 초기값이 마운트 시점의 corpCode 라서 첫 마운트 시 prev === current → reset 미실행 →
  // 이전 회사 chatStore 가 그대로 노출되는 데이터 누출 사고 발생. 깜빡임 짧고 안전성 우선.
  // activeRoom lookup 이 즉시 발사되므로 빈 화면 → hydrate 까지 ~수백 ms 의 짧은 공백만 존재.
  useEffect(() => {
    resetSession();
    closeChat();
    setIsFullscreen(false);
    setInitialLastActiveAt(null);
    setIsExpiredMode(false);
  }, [corpCode, resetSession, closeChat]);

  // 기업 상세
  const { data: detail, isLoading } = useQuery({
    queryKey: ['companyDetail', corpCode],
    queryFn: () => getCompanyDetail(corpCode),
    enabled: !!corpCode,
    staleTime: 1000 * 60 * 5,
  });

  // [활성 방 lookup] — CompanyPage 진입 + 윈도우 포커스 시점에 발사 (다중 탭 동기화).
  // 인증 복원 끝난 후에만 활성화 — refresh race 차단.
  const { data: activeRoom } = useQuery({
    queryKey: ['activeRoom', corpCode],
    queryFn: () => getActiveRoom(corpCode),
    enabled: !!corpCode && chatAuthReady,
    refetchOnWindowFocus: true,
    retry: false,
    staleTime: 0,
  });

  // [메시지 히스토리 hydrate] — 활성 방 lookup 결과 있을 때만 발사.
  // refetchOnWindowFocus: true 로 다른 탭에서 보낸 메시지도 포커스 시 자동 합류.
  //
  // 키를 ['roomEnvelope', roomId] 로 분리한 이유:
  //   - MyPage 의 useQuery 는 같은 roomId 에 대해 ChatTimeline[] (배열) 을 캐시함 (queryKey 'roomMessages').
  //   - 본 query 는 ChatMessagesResponse envelope (객체) 을 캐시.
  //   - 같은 key 를 공유하면 한 컴포넌트가 박은 데이터 모양이 다른 컴포넌트에 cache hit 되어 .map 에러 등 발생.
  const activeRoomId = activeRoom?.roomId ?? null;
  const { data: roomEnvelope } = useQuery({
    queryKey: ['roomEnvelope', activeRoomId],
    queryFn: () => getRoomMessages(activeRoomId!),
    enabled: !!activeRoomId && chatAuthReady,
    refetchOnWindowFocus: true,
    retry: false,
    staleTime: 0,
  });

  // activeRoom 결과 반영 — 있으면 hydrate + 채팅창 자동 열기, 없으면 빈 패널 (사용자 클릭 시 진입)
  useEffect(() => {
    if (!chatAuthReady) return;

    // 활성 방 없음 → 빈 상태로 유지 (사용자가 채팅 버튼 누르면 빈 패널 → 첫 질문 /ask)
    if (activeRoom === null || activeRoom === undefined) {
      // activeRoom undefined 는 lookup 진행 중. null 은 "결과 없음" 확정.
      if (activeRoom === null) {
        setInitialLastActiveAt(null);
        setIsExpiredMode(false);
      }
      return;
    }

    // 활성 방 있음 + 메시지까지 도착하면 hydrate
    if (roomEnvelope && roomEnvelope.roomId === activeRoom.roomId) {
      hydrateRoom(roomEnvelope.roomId, timelineToMessages(roomEnvelope.messages));
      setInitialLastActiveAt(roomEnvelope.lastActiveAt);
      setIsExpiredMode(!roomEnvelope.isActive);
      // 사용자가 이미 채팅 진행 중이었으므로 자동 열기
      openChat();
    }
  }, [activeRoom, roomEnvelope, chatAuthReady, hydrateRoom, openChat]);

  // ChatPanel 콜백 — /ask 응답으로 새 방 생성 시 activeRoom 캐시 무효화 (다음 lookup 에 반영)
  const handleRoomCreated = useCallback(
    (_roomId: number, lastActiveAt: string) => {
      setInitialLastActiveAt(lastActiveAt);
      setIsExpiredMode(false);
      // 다른 탭이 윈도우 포커스 받을 때 새 방 발견하도록 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ['activeRoom', corpCode] });
    },
    [corpCode, queryClient]
  );

  // ChatPanel 콜백 — 새 채팅 시작 / 410 자동 복구 / 만료 배너
  const handleStartFresh = useCallback(() => {
    resetSession();
    setInitialLastActiveAt(null);
    setIsExpiredMode(false);
    // 캐시 정리 — 다음 lookup 에서 닫힌 방 무시하고 새 상태 받아옴
    queryClient.invalidateQueries({ queryKey: ['activeRoom', corpCode] });
    queryClient.removeQueries({ queryKey: ['roomEnvelope'] });
  }, [corpCode, resetSession, queryClient]);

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
              <div className="w-10 h-10 rounded-lg flex items-center justify-center text-green-700 font-bold text-sm">
                {detail?.logoUrl
                  ? <img src={detail.logoUrl} alt={corpName} className="w-full h-full object-contain rounded-lg" />
                  : corpName.slice(0, 2)
                }
              </div>
              <h1 className="text-xl font-bold text-slate-800">{corpName}</h1>
            </div>

            {!isChatOpen ? (
              <button
                onClick={handleOpenChatClick}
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
              initialLastActiveAt={initialLastActiveAt}
              isExpired={isExpiredMode}
              onRoomCreated={handleRoomCreated}
              onStartFresh={handleStartFresh}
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
              initialLastActiveAt={initialLastActiveAt}
              isExpired={isExpiredMode}
              onRoomCreated={handleRoomCreated}
              onStartFresh={handleStartFresh}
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
              initialLastActiveAt={initialLastActiveAt}
              isExpired={isExpiredMode}
              onRoomCreated={handleRoomCreated}
              onStartFresh={handleStartFresh}
              onClose={handleCloseChat}
              onExpire={handleCloseChat}
            />
          </div>
        )}
      </div>

      {/* 비로그인 사용자가 챗봇 버튼 클릭 시 안내 모달 */}
      <LoginRequiredModal
        open={showLoginRequired}
        onConfirm={() => {
          setShowLoginRequired(false);
          // 로그인 후 자동 복귀 위해 from path 전달 (현재 경로 + queryString)
          navigate('/login', { state: { from: location.pathname + location.search } });
        }}
        onCancel={() => setShowLoginRequired(false)}
      />
    </div>
  );
}
