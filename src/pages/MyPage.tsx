import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChatMessageBubble } from '../components/ChatMessage';
import { SourceModal } from '../components/SourceModal';
import CompanyLogo from '../components/CompanyLogo';
import { listRooms, getRoomTimeline } from '../services/chat';
import type { ChatRoomListItem, ChatTimeline } from '../types';

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

const dateKey = (iso: string) => iso.slice(0, 10);

export default function MyPage() {
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['chatRooms'],
    queryFn: listRooms,
  });

  const grouped = rooms.reduce<Record<string, ChatRoomListItem[]>>((acc, room) => {
    const key = dateKey(room.createdAt);
    if (!acc[key]) acc[key] = [];
    acc[key].push(room);
    return acc;
  }, {});

  const sortedDateKeys = Object.keys(grouped).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  const isPanelOpen = selectedRoomId !== null;

  return (
    <main className="flex-1 bg-slate-50">
      <div className="flex gap-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* 왼쪽: 대화방 목록 */}
        <div className={`min-w-0 transition-all duration-300 ${isPanelOpen ? 'flex-[1]' : 'flex-1 max-w-3xl mx-auto w-full'}`}>
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-bold text-slate-800">채팅 히스토리</h1>
          </div>

          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 bg-white rounded-xl animate-pulse border border-slate-100" />
              ))}
            </div>
          )}

          {!isLoading && rooms.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <p className="text-4xl mb-3">📭</p>
              <p className="text-sm">채팅 기록이 없습니다.</p>
            </div>
          )}

          <div className="space-y-6">
            {sortedDateKeys.map((dateStr) => (
              <div key={dateStr}>
                <p className="text-xs font-semibold text-slate-400 mb-2 px-1">
                  {formatDate(dateStr)}
                </p>
                <div className="space-y-2">
                  {grouped[dateStr].map((room) => (
                    <button
                      key={room.roomId}
                      onClick={() => {
                        setSelectedRoomId(room.roomId);
                        setIsExpanded(false);
                      }}
                      className={`
                        w-full flex items-center gap-4 px-5 py-4
                        bg-white border rounded-xl
                        hover:border-green-300 hover:shadow-sm
                        transition-all text-left
                        ${selectedRoomId === room.roomId
                          ? 'border-green-400 shadow-sm'
                          : 'border-slate-100'}
                      `}
                    >
                      <CompanyLogo
                        logoUrl={room.logoUrl}
                        corpName={room.corpName}
                      />
                      <span className="flex-1 text-sm text-slate-600 truncate">
                        {room.roomTitle}
                      </span>
                      <span className="flex-shrink-0 text-xs text-slate-400">
                        {new Date(room.createdAt).toLocaleTimeString('ko-KR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 오른쪽: 선택된 대화 읽기 전용 패널 */}
        {isPanelOpen && !isExpanded && (
          <div
            className="hidden lg:flex flex-col flex-[2] min-w-0 rounded-xl overflow-hidden border border-slate-200 shadow-lg bg-white"
            style={{ height: 'calc(100vh - 8rem)', position: 'sticky', top: '5rem' }}
          >
            <ReadOnlyPanel
              roomId={selectedRoomId}
              isExpanded={false}
              onExpand={() => setIsExpanded(true)}
              onClose={() => setSelectedRoomId(null)}
            />
          </div>
        )}

        {isPanelOpen && isExpanded && (
          <div className="fixed inset-0 z-50 flex flex-col bg-white">
            <ReadOnlyPanel
              roomId={selectedRoomId}
              isExpanded={true}
              onExpand={() => setIsExpanded(false)}
              onClose={() => { setIsExpanded(false); setSelectedRoomId(null); }}
            />
          </div>
        )}

        {isPanelOpen && !isExpanded && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col bg-white">
            <ReadOnlyPanel
              roomId={selectedRoomId}
              isExpanded={false}
              onExpand={() => setIsExpanded(true)}
              onClose={() => setSelectedRoomId(null)}
            />
          </div>
        )}
      </div>
    </main>
  );
}

// ─── 읽기 전용 패널 ────────────────────────────────────────────

interface ReadOnlyPanelProps {
  roomId: number;
  isExpanded: boolean;
  onExpand: () => void;
  onClose: () => void;
}

function ReadOnlyPanel({ roomId, isExpanded, onExpand, onClose }: ReadOnlyPanelProps) {
  const { data: timeline = [], isLoading } = useQuery<ChatTimeline[]>({
    queryKey: ['roomMessages', roomId],
    queryFn: () => getRoomTimeline(roomId),
    enabled: !!roomId,
  });

  const [sourceModalIdx, setSourceModalIdx] = useState<number | null>(null);
  const activeItem = sourceModalIdx !== null ? timeline[sourceModalIdx] : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 bg-green-700 flex-shrink-0">
        <div>
          <p className="text-xs text-green-200">대화 기록</p>
          <p className="text-sm font-bold text-white">읽기 전용</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onExpand}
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
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-green-200 hover:text-white hover:bg-green-600 rounded-full transition-colors"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar bg-slate-50">
        {isLoading && (
          <div className="flex justify-center pt-8">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}

        {!isLoading && timeline.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2 py-8 text-center">
            <p className="text-sm">저장된 대화 내용이 없습니다.</p>
          </div>
        )}

        {timeline.map((item, i) => (
          <div key={i}>
            <ChatMessageBubble message={{ id: `q-${i}`, role: 'user', content: item.question }} />
            <ChatMessageBubble
              message={{ id: `a-${i}`, role: 'assistant', content: item.answer }}
              hasSource={!!item.sourceContent}
              onOpenSource={() => setSourceModalIdx(i)}
            />
          </div>
        ))}
      </div>

      <SourceModal
        open={activeItem !== null}
        sourceContent={activeItem?.sourceContent ?? null}
        groundedScore={activeItem?.groundedScore ?? null}
        onClose={() => setSourceModalIdx(null)}
      />
    </div>
  );
}
