import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChatMessageBubble } from '../components/ChatMessage';
import { getRoomMessages } from '../services/chat';

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function ChatHistoryPage() {
  const { roomId = '' } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const numericRoomId = Number(roomId);

  const { data: timeline = [], isLoading, isError } = useQuery({
    queryKey: ['roomMessages', numericRoomId],
    queryFn: () => getRoomMessages(numericRoomId),
    enabled: !!numericRoomId,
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

  if (isError) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-500">대화 내용을 불러오지 못했습니다.</p>
        <button
          onClick={() => navigate('/mypage')}
          className="px-4 py-2 bg-green-700 text-white rounded-lg text-sm"
        >
          마이페이지로 돌아가기
        </button>
      </main>
    );
  }

  const startedAt = timeline[0]?.createdAt;

  return (
    <main className="flex-1 bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* 네비게이션 */}
        <div className="flex items-center gap-2 mb-6 text-sm">
          <button
            onClick={() => navigate('/mypage')}
            className="text-slate-400 hover:text-green-700 transition-colors"
          >
            ← 마이페이지
          </button>
          {startedAt && (
            <>
              <span className="text-slate-300">/</span>
              <span className="text-slate-400 text-xs">{formatDate(startedAt)}</span>
            </>
          )}
        </div>

        {/* 대화 내용 */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-green-700">
            <p className="text-xs text-green-200">대화 기록 (읽기 전용)</p>
          </div>

          <div className="p-4 space-y-1 min-h-[400px]">
            {timeline.length === 0 && (
              <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                <p className="text-sm">저장된 대화 내용이 없습니다.</p>
              </div>
            )}
            {timeline.map((item, i) => (
              <div key={i}>
                <ChatMessageBubble message={{ id: `q-${i}`, role: 'user', content: item.question }} />
                <ChatMessageBubble message={{ id: `a-${i}`, role: 'assistant', content: item.answer }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
