// ============================================================
// 공통 에러 페이지
// - 백엔드 ErrorCode (INVALID_TOKEN / COMPANY_NOT_FOUND 등) 기반 메시지 매핑
// - 세 가지 진입 경로 모두 지원:
//   (1) navigate('/error', { state: { code, message?, traceId? } })
//   (2) 라우터 errorElement — 라우트 내부 throw / 매칭 실패
//   (3) catchAll path '*' — 정의 안 된 URL
// - 기존 톤(slate-50 배경 + 흰 카드 + green-700 액센트) 유지
// ============================================================

import { Link, useLocation, useNavigate, useRouteError, isRouteErrorResponse } from 'react-router-dom';

interface ErrorPreset {
  statusLabel: string;
  title: string;
  description: string;
}

const ERROR_PRESETS: Record<string, ErrorPreset> = {
  // ===== 라우트 / 페이지 =====
  NOT_FOUND: {
    statusLabel: '404',
    title: '페이지를 찾을 수 없어요',
    description: '주소가 잘못되었거나 페이지가 삭제·이동되었을 수 있어요.',
  },

  // ===== 인증·인가 =====
  INVALID_TOKEN: {
    statusLabel: '401',
    title: '로그인이 필요해요',
    description: '세션이 만료되었거나 인증이 필요한 페이지예요. 다시 로그인해 주세요.',
  },
  USER_WITHDRAWN: {
    statusLabel: '403',
    title: '탈퇴된 계정이에요',
    description: '이 계정은 탈퇴 처리되었어요. 새 계정으로 가입하거나 다른 계정으로 로그인해 주세요.',
  },
  INVALID_LOGIN_METHOD: {
    statusLabel: '403',
    title: '로그인 방식이 달라요',
    description: '이 계정은 소셜 로그인 전용 계정이에요. 해당 소셜 로그인으로 다시 시도해 주세요.',
  },
  OAUTH_USER_PASSWORD_CHANGE_DENIED: {
    statusLabel: '403',
    title: '비밀번호를 바꿀 수 없어요',
    description: '소셜 로그인 계정은 비밀번호 변경을 지원하지 않아요.',
  },
  INVALID_REFRESH_TOKEN: {
    statusLabel: '401',
    title: '세션이 만료됐어요',
    description: '다시 로그인해 주세요.',
  },
  REFRESH_TOKEN_REUSED: {
    statusLabel: '401',
    title: '보안을 위해 로그아웃됐어요',
    description: '이미 사용된 인증 정보가 감지돼 모든 세션이 종료됐어요. 다시 로그인해 주세요.',
  },

  // ===== 도메인 =====
  COMPANY_NOT_FOUND: {
    statusLabel: '404',
    title: '해당 기업을 찾을 수 없어요',
    description: '잘못된 기업번호이거나 운영상 비공개 처리된 기업일 수 있어요.',
  },
  CHAT_ROOM_NOT_FOUND: {
    statusLabel: '404',
    title: '대화방을 찾을 수 없어요',
    description: '존재하지 않거나 이미 숨김 처리된 대화방이에요.',
  },
  CHAT_ROOM_EXPIRED: {
    statusLabel: '410',
    title: '대화방이 만료됐어요',
    description: '30분간 활동이 없어 자동 만료됐어요. 새 대화를 시작해 주세요.',
  },

  // ===== 회원가입·입력 =====
  PASSWORD_POLICY_VIOLATION: {
    statusLabel: '400',
    title: '비밀번호 정책에 맞지 않아요',
    description: '8자 이상, 대/소문자·숫자·특수문자를 각각 1개 이상 포함해 주세요.',
  },
  INVALID_USER_ID_FORMAT: {
    statusLabel: '400',
    title: '아이디 형식이 올바르지 않아요',
    description: '영문 소문자와 숫자 4~20자로만 입력해 주세요.',
  },
  USER_ID_DUPLICATED: {
    statusLabel: '409',
    title: '이미 사용 중인 아이디예요',
    description: '다른 아이디로 다시 시도해 주세요.',
  },
  VALIDATION_FAILED: {
    statusLabel: '400',
    title: '입력값을 확인해 주세요',
    description: '필수 항목이 누락되었거나 형식이 맞지 않아요.',
  },

  // ===== FastAPI 업스트림 =====
  UPSTREAM_TIMEOUT: {
    statusLabel: '504',
    title: 'AI 응답이 늦어지고 있어요',
    description: '잠시 후 다시 시도해 주세요. 같은 증상이 반복되면 시스템 상태를 확인 중일 수 있어요.',
  },
  UPSTREAM_ERROR: {
    statusLabel: '502',
    title: 'AI 서버에 문제가 있어요',
    description: '잠시 후 다시 시도해 주세요.',
  },
  UPSTREAM_UNAVAILABLE: {
    statusLabel: '502',
    title: 'AI 서버에 연결할 수 없어요',
    description: '일시적인 문제일 수 있어요. 잠시 후 다시 시도해 주세요.',
  },
  UPSTREAM_RATE_LIMITED: {
    statusLabel: '429',
    title: '요청이 너무 많아요',
    description: '잠시 후 다시 시도해 주세요.',
  },
  CONTEXT_TOO_LONG: {
    statusLabel: '413',
    title: '대화가 너무 길어요',
    description: '새 대화를 시작해 주세요.',
  },
  CONTENT_FILTERED: {
    statusLabel: '422',
    title: '답변할 수 없는 내용이에요',
    description: '정책에 의해 답변이 차단됐어요. 다른 질문을 시도해 주세요.',
  },
  ANSWER_NOT_TRUSTWORTHY: {
    statusLabel: '502',
    title: '검증된 답변을 만들지 못했어요',
    description: '다시 시도해 주세요.',
  },

  // ===== OAuth =====
  OAUTH_FAILED: {
    statusLabel: '400',
    title: '소셜 로그인에 실패했어요',
    description: '잠시 후 다시 시도하거나 다른 로그인 방식을 이용해 주세요.',
  },
  OAUTH_UNLINK_FAILED: {
    statusLabel: '502',
    title: '소셜 연동 해제에 실패했어요',
    description: '잠시 후 다시 시도해 주세요.',
  },

  // ===== 기본 fallback =====
  INTERNAL_BUG: {
    statusLabel: '500',
    title: '서비스에 일시적인 문제가 있어요',
    description: '잠시 후 다시 시도해 주세요. 같은 증상이 반복되면 운영자에게 알려주세요.',
  },
  DEFAULT: {
    statusLabel: 'ERR',
    title: '문제가 발생했어요',
    description: '잠시 후 다시 시도해 주세요.',
  },
};

interface ErrorState {
  code?: string;
  message?: string;
  traceId?: string;
}

/**
 * 데이터 소스 우선순위:
 *   1. location.state ({ code, message?, traceId? })   — SPA 내부 navigate
 *   2. URL query (?code=...&traceId=...)              — 풀 리로드 진입 (axios 인터셉터 redirect 등)
 *   3. router errorElement (useRouteError)            — 라우트 자체 throw
 *   4. catchAll '*' (위 모두 없으면 NOT_FOUND)
 */
function resolveError(
  state: ErrorState | null,
  search: string,
  routeError: unknown
): { code: string; customMessage?: string; traceId?: string } {
  if (state?.code) {
    return { code: state.code, customMessage: state.message, traceId: state.traceId };
  }
  const sp = new URLSearchParams(search);
  const queryCode = sp.get('code');
  if (queryCode) {
    return { code: queryCode, traceId: sp.get('traceId') ?? undefined };
  }
  if (isRouteErrorResponse(routeError)) {
    if (routeError.status === 404) return { code: 'NOT_FOUND' };
    return { code: 'INTERNAL_BUG', customMessage: routeError.statusText };
  }
  if (routeError instanceof Error) {
    return { code: 'INTERNAL_BUG', customMessage: routeError.message };
  }
  return { code: 'NOT_FOUND' };
}

export default function ErrorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const routeError = useRouteError();

  const { code, customMessage, traceId } = resolveError(
    location.state as ErrorState | null,
    location.search,
    routeError
  );

  const preset = ERROR_PRESETS[code] ?? ERROR_PRESETS.DEFAULT;
  const isAuthError =
    code === 'INVALID_TOKEN' ||
    code === 'INVALID_REFRESH_TOKEN' ||
    code === 'REFRESH_TOKEN_REUSED';

  return (
    <main className="flex-1 flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10">
          {/* 큰 상태 코드 — 누구나 익숙한 HTTP-like 신호 */}
          <div className="text-6xl font-bold text-green-700 mb-5 tracking-tight">
            {preset.statusLabel}
          </div>

          {/* 백엔드 ErrorCode — 개발 환경에서만 노출 (운영에서는 내부 구조 추측 가능성 차단) */}
          {import.meta.env.DEV && (
            <div className="text-[11px] text-slate-400 font-mono mb-5 uppercase tracking-wider">
              {code}
            </div>
          )}

          {/* 제목 */}
          <h1 className="text-lg sm:text-xl font-bold text-slate-800 mb-3">
            {preset.title}
          </h1>

          {/* 설명 — customMessage 우선, 없으면 preset description */}
          <p className="text-sm text-slate-500 leading-relaxed mb-8 whitespace-pre-line">
            {customMessage ?? preset.description}
          </p>

          {/* 액션 버튼 */}
          <div className="flex flex-col gap-2">
            {isAuthError ? (
              <Link
                to="/login"
                className="w-full py-3 bg-green-700 text-white rounded-lg font-semibold text-sm hover:bg-green-800 transition-colors"
              >
                로그인 페이지로
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full py-3 bg-green-700 text-white rounded-lg font-semibold text-sm hover:bg-green-800 transition-colors"
              >
                메인으로 가기
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-sm hover:bg-slate-50 transition-colors"
            >
              이전 페이지로
            </button>
          </div>

          {/* traceId — 운영 문의 시 서버 로그 즉시 매칭용. 클릭으로 복사. */}
          {traceId && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(traceId).catch(() => {});
              }}
              className="mt-6 text-[10px] text-slate-300 font-mono break-all hover:text-slate-500 transition-colors"
              title="클릭하면 클립보드에 복사 — 문의 시 함께 보내주세요"
            >
              문의 코드: {traceId}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
