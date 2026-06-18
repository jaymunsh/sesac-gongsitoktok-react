// ============================================================
// 로그아웃 확인 모달
// - "로그아웃 하시겠습니까?" 확인 다이얼로그
// - 예: 로그아웃 처리 후 메인 페이지로 이동
// - 아니오: 모달만 닫기
// - 배경 클릭 시에도 닫힘
// ============================================================

import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { logout } from '../services/auth';

interface LogoutModalProps {
  onClose: () => void;
}

export default function LogoutModal({ onClose }: LogoutModalProps) {
  const { clearAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();        // 토큰 삭제
    clearAuth();           // 스토어 초기화
    onClose();
    navigate('/');
  };

  return (
    // 배경 오버레이: 클릭 시 모달 닫기
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={onClose}
    >
      {/* 모달 박스: 클릭 이벤트 버블링 방지 */}
      <div
        className="bg-white rounded-xl shadow-xl p-8 w-80 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-lg font-semibold text-slate-800 mb-6">
          로그아웃 하시겠습니까?
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={handleLogout}
            className="px-6 py-2 bg-green-700 text-white rounded-lg font-medium hover:bg-green-800 transition-colors"
          >
            네
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2 border border-slate-300 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition-colors"
          >
            아니오
          </button>
        </div>
      </div>
    </div>
  );
}
