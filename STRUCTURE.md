# 공시 인사이트 — 프론트엔드 구조 문서

## 기술 스택

| 항목 | 기술 |
|---|---|
| 프레임워크 | React 19 + TypeScript |
| 빌드 | Vite |
| 스타일링 | Tailwind CSS v4 |
| 라우팅 | React Router v7 (createBrowserRouter) |
| 클라이언트 상태 | Zustand |
| 서버 상태 / API | TanStack Query (React Query v5) |
| HTTP 클라이언트 | Axios |

---

## 컬러 팔레트

| 역할 | Tailwind 클래스 | Hex |
|---|---|---|
| Primary (버튼, 강조) | `green-700` | `#15803d` |
| Accent (hover, 활성 탭) | `green-500` / `green-600` | `#22c55e` |
| Background | `white` | `#ffffff` |
| Surface (카드, 패널) | `green-50` / `slate-50` | `#f0fdf4` |
| Border | `slate-200` | `#e2e8f0` |
| Text Primary | `slate-800` | `#1e293b` |
| Text Secondary | `slate-400` / `slate-500` | `#64748b` |
| Danger (에러, 중단) | `red-600` | `#dc2626` |

---

## 폴더 구조

```
src/
├── assets/
│   └── logos/               # 기업 로고 파일 (추후 추가)
│
├── components/              # 재사용 UI 컴포넌트
│   ├── Header.tsx           # 전역 헤더 (로고 / 사이트명 / 로그인·마이페이지)
│   ├── LogoutModal.tsx      # 로그아웃 확인 모달
│   ├── CompanyCard.tsx      # 메인 그리드 기업 카드
│   ├── CompanyNav.tsx       # 기업 상세 페이지 상단 10개 탭 네비
│   ├── CompanySummary.tsx   # 공시 요약 + 추가공시 목록 (CompanyPage·ChatHistoryPage 공용)
│   ├── ChatPanel.tsx        # 채팅 패널 전체 (메시지 목록 + 입력창 + 중단 버튼)
│   └── ChatMessage.tsx      # 메시지 버블 (user/assistant) + StreamingMessage
│
├── pages/                   # 페이지 컴포넌트 (라우터와 1:1)
│   ├── MainPage.tsx         # / — 기업 그리드
│   ├── CompanyPage.tsx      # /company/:companyId — 기업 상세 + 채팅 패널
│   ├── LoginPage.tsx        # /login
│   ├── SignupPage.tsx       # /signup
│   ├── MyPage.tsx           # /mypage — 채팅 히스토리 대시보드
│   └── ChatHistoryPage.tsx  # /mypage/session/:sessionId — 히스토리 상세 (읽기전용)
│
├── services/                # API 함수 (백엔드 통신 계층)
│   ├── api.ts               # Axios 인스턴스 (토큰 인터셉터, 401 처리)
│   ├── auth.ts              # login / signup / logout
│   ├── company.ts           # getCompanies / getCompanySummary
│   └── chat.ts              # streamChat (SSE) / getChatHistory / getChatSession
│
├── store/                   # Zustand 전역 클라이언트 상태
│   ├── authStore.ts         # user / isLoggedIn / setAuth / clearAuth
│   └── chatStore.ts         # isChatOpen / messages / isStreaming / streamingContent
│
├── hooks/                   # 커스텀 훅
│   ├── useSSEChat.ts        # SSE 스트리밍 채팅 로직 (AbortController 포함)
│   └── useInfiniteScroll.ts # IntersectionObserver 기반 무한스크롤
│
├── mocks/
│   └── mockData.ts          # 더미 데이터 (기업 목록, 공시 요약, 채팅 히스토리)
│
├── types/
│   └── index.ts             # 전체 타입 정의 (Company, ChatSession, SSEEvent 등)
│
├── router/
│   └── index.tsx            # createBrowserRouter 정의 + ProtectedRoute
│
├── App.tsx                  # 루트 컴포넌트 (QueryClient + RouterProvider)
├── main.tsx                 # React DOM 진입점
└── index.css                # Tailwind 임포트 + 전역 커스텀 스타일
```

---

## 라우트 구조

```
/                                → MainPage (10개 기업 그리드)
/company/:companyId              → CompanyPage (공시 요약 + 채팅 패널)
/login                           → LoginPage
/signup                          → SignupPage
/mypage                [보호]    → MyPage (히스토리 대시보드)
/mypage/session/:sessionId [보호] → ChatHistoryPage (읽기전용)
```

> **[보호]** = ProtectedRoute 적용. 비로그인 접근 시 `/login` 으로 리다이렉트.

---

## 상태 관리 전략

### Zustand (클라이언트 상태)

| 스토어 | 관리하는 상태 | 사용 위치 |
|---|---|---|
| `authStore` | user, isLoggedIn | Header, ProtectedRoute, 로그인/로그아웃 |
| `chatStore` | isChatOpen, messages, isStreaming, streamingContent | CompanyPage, ChatPanel, useSSEChat |

### TanStack Query (서버 상태)

| 쿼리키 | 함수 | 사용 페이지 |
|---|---|---|
| `['companies']` | `getCompanies` | MainPage |
| `['companySummary', companyId]` | `getCompanySummary` | CompanyPage |
| `['chatHistory', companyId?]` | `getChatHistory` | MyPage (무한스크롤) |
| `['chatSession', sessionId]` | `getChatSession` | ChatHistoryPage |

---

## SSE 채팅 스트리밍 전체 플로우

```
사용자 입력 → [Enter / 전송 버튼]
        │
        ▼
useSSEChat.sendMessage(question)
  1. chatStore.addUserMessage()        → 유저 메시지 즉시 표시
  2. chatStore.setIsStreaming(true)    → 입력창 비활성화, 중단 버튼 표시
  3. AbortController 생성             → 중단 시 취소 가능
        │
        ▼
services/chat.ts → streamChat()
  [Mock] 30ms 간격으로 글자 하나씩 onToken 호출
  [실제] fetch('/api/chat/stream') → ReadableStream → SSE 파싱
        │
        ├─ type: "token"  → chatStore.appendToken(content)
        │                   → streamingContent에 글자 누적
        │                   → StreamingMessage 컴포넌트가 실시간 렌더링
        │
        ├─ type: "done"   → chatStore.finalizeAssistantMessage()
        │                   → streamingContent → messages 배열로 이동
        │                   → isStreaming: false → 입력창 재활성화
        │
        └─ type: "error"  → 에러 텍스트 append → finalizeAssistantMessage()

중단 버튼 클릭:
  AbortController.abort() → fetch 취소 → finalizeAssistantMessage()
```

### 실제 API 연동 시 교체 방법

`services/chat.ts`의 `streamChat` 함수에서 MOCK 블록을 삭제하고
주석 처리된 `fetch` 블록을 활성화하면 됨. 다른 파일은 수정 불필요.

---

## Mock → 실제 API 교체 가이드

모든 서비스 함수는 TODO 주석으로 교체 위치를 명시.

```
services/auth.ts     → login / signup / logout 함수 내부
services/company.ts  → getCompanies / getCompanySummary 함수 내부
services/chat.ts     → streamChat (SSE) / getChatHistory / getChatSession 함수 내부
```

환경변수:
```
# .env.local
VITE_API_BASE_URL=https://api.your-backend.com
```

설정 없으면 Vite 프록시 (`/api` → `http://localhost:8000`) 사용.

---

## 무한 스크롤

`useInfiniteScroll` 훅이 `IntersectionObserver`로 리스트 하단 sentinel 요소를 감시.
sentinel이 뷰포트에 진입하면 `fetchNextPage` 호출.

사용 페이지: `MyPage` (채팅 히스토리 목록)

---

## 반응형 브레이크포인트

| 화면 | 동작 |
|---|---|
| `md` 이상 (768px+) | 메인 그리드 5열 |
| `lg` 이상 (1024px+) | CompanyPage: 왼쪽 요약 + 오른쪽 채팅 패널 나란히 |
| `lg` 미만 | CompanyPage: 채팅 패널이 풀스크린 오버레이로 전환 |
| `sm` 미만 | CompanyNav 가로 스크롤, 헤더 사이트명 숨김 |

---

## 개발 서버 실행

```bash
npm run dev
```

기본 포트: `http://localhost:5173`

백엔드 없이도 mock 데이터로 모든 기능 동작함.
