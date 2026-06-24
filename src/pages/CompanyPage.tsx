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
  const { data: detail, isLoading, isError: isDetailError, refetch: refetchDetail } = useQuery({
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

    // 활성 방 있음 + 메시지까지 도착하면 hydrate 시도
    if (roomEnvelope && roomEnvelope.roomId === activeRoom.roomId) {
      const serverMessages = timelineToMessages(roomEnvelope.messages);
      const { currentRoomId: storeRoomId, messages: localMessages } = useChatStore.getState();

      // hydrate 발동 조건:
      //   ① 방이 바뀐 경우 (storeRoomId 가 다르거나 비어있음 — 첫 진입 / 다른 방 전환)
      //   ② 서버 timeline 이 로컬보다 더 긴 경우 (다른 탭에서 보낸 새 턴 합류)
      // 둘 다 아니면 = 서버가 로컬보다 뒤처져 있다 → in-flight mutation 중 stale 응답이
      // 낙관적 user 말풍선을 덮는 사고 방지를 위해 hydrate 를 건너뛰고 로컬을 신뢰.
      const isNewRoom = storeRoomId !== roomEnvelope.roomId;
      const serverIsAhead = serverMessages.length > localMessages.length;
      if (isNewRoom || serverIsAhead) {
        hydrateRoom(roomEnvelope.roomId, serverMessages);
      }

      setInitialLastActiveAt(roomEnvelope.lastActiveAt);
      setIsExpiredMode(!roomEnvelope.isActive);

      // 자동 열기는 새 방 진입 시점에만 — refetch 마다 강제로 열면 사용자가 닫아둔 패널이 다시 튀어나옴
      if (isNewRoom) {
        openChat();
      }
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
    // activeRoom 캐시를 선제적으로 null 로 박음 — close 실패/백엔드 지연으로 직후 refetch 가
    // 옛 만료 방을 다시 끌어와 hydrate 가 옛 메시지를 복원하는 경합 방지.
    // 이후의 invalidate 가 정상 케이스에선 null 로 자연스럽게 재확정.
    queryClient.setQueryData(['activeRoom', corpCode], null);
    queryClient.removeQueries({ queryKey: ['roomEnvelope'] });
    queryClient.invalidateQueries({ queryKey: ['activeRoom', corpCode] });
  }, [corpCode, resetSession, queryClient]);

  const handleCloseChat = () => {
    closeChat();
    setIsFullscreen(false);
  };

  // 만료 모달의 "그냥 닫기" 전용 — 패널은 닫되 만료 상태(isExpiredMode)는 살려둠.
  // 그래야 사용자가 다시 챗봇 버튼을 눌렀을 때 ChatPanel 이 isExpired=true 로 마운트되어
  // 만료 배너 + 입력 disabled 상태로 노출되고, 정상 채팅인 척 되살아나지 않음.
  const handleExpireDismiss = () => {
    setIsExpiredMode(true);
    closeChat();
    setIsFullscreen(false);
  };

  const corpName = detail?.corpName ?? corpCode;

  return (
    <div className="flex flex-col flex-1">
      <div className="flex flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">

        {/* 왼쪽: 기업 정보 + 공시 요약 */}
        <div className="flex-1 min-w-0 space-y-5 transition-all duration-300">

          {isLoading ? (
            // 로딩 중 — 헤더/요약/채팅 진입 모두 숨기고 중앙 스피너만 표시.
            // (corpName 폴백이 corpCode 8자리 그대로 헤더에 깜빡이는 깨진 화면 회피)
            <div className="flex flex-col items-center justify-center py-32 gap-3">
              <div className="w-10 h-10 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-slate-400">기업 정보 불러오는 중...</p>
            </div>
          ) : isDetailError ? (
            // 기업 정보 호출 실패 — 헤더/요약/채팅 진입 전부 숨기고 인라인 에러 카드 표시.
            // (corpName 폴백이 corpCode 8자리 그대로 노출되는 깨진 화면 회피)
            <div className="flex flex-col items-center justify-center py-20 px-6">
              <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                  </svg>
                </div>
                <h2 className="text-base font-bold text-slate-800 mb-1">기업 정보를 불러올 수 없어요</h2>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  네트워크 상태를 확인하시거나<br />잠시 후 다시 시도해 주세요.
                </p>
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => navigate('/')}
                    className="flex-1 py-2.5 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    메인으로
                  </button>
                  <button
                    onClick={() => refetchDetail()}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-green-700 rounded-lg hover:bg-green-800 transition-colors"
                  >
                    다시 시도
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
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

              {/* 공시 요약 — 로딩/에러는 상단 분기에서 처리되므로 여기서는 detail 만 체크 */}
              {detail ? <CompanySummary data={detail} /> : null}
            </>
          )}
        </div>

        {/* 채팅 패널 — 데스크탑 사이드 패널 */}
        {!isLoading && !isDetailError && isChatOpen && !isFullscreen && (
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
              onExpire={handleExpireDismiss}
            />
          </div>
        )}

        {/* 전체화면 모드 */}
        {!isLoading && !isDetailError && isChatOpen && isFullscreen && (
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
              onExpire={handleExpireDismiss}
            />
          </div>
        )}

        {/* 모바일: 풀스크린 오버레이 */}
        {!isLoading && !isDetailError && isChatOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col">
            <ChatPanel
              corpCode={corpCode}
              companyName={corpName}
              initialLastActiveAt={initialLastActiveAt}
              isExpired={isExpiredMode}
              onRoomCreated={handleRoomCreated}
              onStartFresh={handleStartFresh}
              onClose={handleCloseChat}
              onExpire={handleExpireDismiss}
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
