# 프로젝트 가이드 (frontsample)

공시 정보를 보여주고 기업별 공시 자료 기반 챗봇을 제공하는 프론트엔드 프로젝트.
요구사항 원본: `프론트샘플프롬프트.md` — 변경/추가 요구사항은 이 파일에 반영.

---

## 1. 기술 스택 (고정)

- **React + TypeScript** — 모든 컴포넌트/유틸은 `.tsx`/`.ts`.
- **Tailwind CSS** — 인라인 스타일/별도 CSS 모듈 사용 금지. 디자인 토큰은 `tailwind.config.ts` `theme.extend`에 정의.
- **Zustand** — 클라이언트 상태 (인증 세션, UI 상태, 진행 중 채팅 입력 등).
- **TanStack Query** — 서버 상태/API 요청 (캐싱, 무한스크롤, 리트라이). Zustand에 서버 응답을 직접 넣지 말 것.
- **라우팅** — React Router v6 기반. 코드 스플리팅 고려.
- **베이스는 웹**, 단 모바일/태블릿 반응형 필수. (앱 패키징도 가능하도록 웹 표준 위주 작성)

---

## 2. 폴더 구조 (제안 → 사용자 확인 후 진행)

새로운 구조를 도입하기 전에 **트리를 먼저 보여주고 사용자 확인을 받은 뒤** 실제 파일을 생성한다.

```
src/
  app/                # 라우터, 전역 Provider (QueryClient, Router)
  pages/              # 라우트 단위 화면 (MainPage, CompanyPage, ChatPage, Auth, MyPage)
  features/           # 도메인별 기능 (chat, company, auth, mypage)
    chat/
      components/
      hooks/
      store/          # zustand slice
      types.ts
  components/         # 공용 UI (Button, Modal, Header, CompanyTabBar 등)
  services/
    api/              # ★ API 레이어 — mock/real 교체 지점
      mock/           # 초기 더미 데이터/핸들러
      real/           # 실제 백엔드 연결 시 구현
      index.ts        # env로 mock/real 스위치
    sse/              # SSE 채팅 스트리밍 클라이언트
  hooks/              # 공용 hooks
  lib/                # 순수 유틸 (date, format, classNames)
  styles/
  types/              # 전역 타입
  mocks/              # mock data JSON (10대 기업 정보 등)
```

### 핵심 원칙
- **services/api는 백엔드 교체 지점.** UI/hooks는 API 함수 시그니처에만 의존, fetch URL을 직접 호출하지 말 것.
- 한 파일이 300줄을 넘으면 분할 검토.
- `features/*` 안에서만 쓰는 컴포넌트는 `components/`로 끌어올리지 말 것.

---

## 3. 디자인 시스템

공시(공식 정보) 사이트 → **신뢰감 있는 톤**. 흰 바탕 베이스.

**컬러 팔레트 (Tailwind theme.extend.colors에 등록)**
- `primary` — 짙은 네이비/블루 (신뢰): 예) `#1E3A8A`
- `accent` — 차분한 틸/시안 (강조): 예) `#0EA5E9`
- `neutral` — 그레이 스케일 (텍스트/보더)
- `success` / `warning` / `danger` — 상태 색
- 배경은 기본 `white`, 보조는 `slate-50`

폰트는 한글 가독성 좋은 sans-serif 기본 (Pretendard 권장).

---

## 4. 라우트 구조

```
/                       → 메인 (10대 기업 로고 그리드)
/login, /signup
/company/:companyId     → 기업 요약 + 헤더 하단 10개 기업 탭 + 우상단 채팅 버튼
/company/:companyId/chat → 채팅 시작 후 UI (스트리밍 모드)
/mypage                 → 대시보드 (요약 + 날짜)
/mypage/history         → 시간/기업별 필터, 날짜 역순 정렬, 무한스크롤
/mypage/history/:chatId → 저장된 채팅 + 당시 요약 데이터 (읽기 전용)
```

- 모든 리스트형 화면 스크롤은 **무한스크롤** (`useInfiniteQuery`).
- 마이페이지 히스토리: 기본 정렬 최신순, 기업별 필터 지원.
- `/mypage/history/:chatId`는 **읽기 전용** — 입력창 렌더링하지 말 것.

---

## 5. 10대 기업 (mock data)

초기에는 mock에 10개 기업 고정 (`src/mocks/companies.ts`).
각 기업: `id`, `name`, `logoUrl`, `summary`, `metrics` 등. 데이터 스펙은 사용자가 추후 제공 → **임시 더미로 진행**.

---

## 6. 채팅 SSE 스트리밍 (가장 중요)

### 이벤트 프로토콜
백엔드 → 프론트 SSE 이벤트 3종:
- `token` — `{ content: string }` — assistant 메시지에 **이어 붙임**.
- `done` — 스트림 종료, 메시지 확정 및 히스토리에 저장.
- `error` — 에러 표시, 부분 메시지는 유지하고 재시도 UI 제공.

### 프론트 동작 플로우
1. 사용자가 질문 전송 → `user` 메시지를 상태에 즉시 추가.
2. 빈 `assistant` 메시지를 placeholder로 추가 (streaming 플래그 on).
3. `EventSource` (또는 fetch + ReadableStream) 으로 연결.
4. `token` 이벤트마다 placeholder 메시지의 `content`에 append → 리렌더링.
5. `done` 수신 → streaming 플래그 off, 메시지 확정, 채팅 히스토리에 저장 (요약 데이터 스냅샷 함께).
6. `error` 수신 또는 네트워크 끊김 → 에러 상태로 전환, 재시도 버튼 노출.

### 스트리밍 중 UX
- 입력창 **disabled**.
- 로딩 인디케이터 (타이핑 점 등) 표시.
- **중단(Stop) 버튼** 노출 → 클릭 시 `AbortController.abort()` 호출, 부분 메시지는 유지.

### 코드 위치
- 스트리밍 클라이언트: `src/services/sse/chatStream.ts` (AbortController 반환).
- 채팅 상태: `src/features/chat/store/` (Zustand) — 메시지 배열, streaming 플래그, 현재 abortController.
- 컴포넌트는 store만 구독, fetch 직접 호출 금지.

### 채팅 히스토리 저장
- 채팅 종료 시 `{ chatId, companyId, startedAt, messages[], summarySnapshot }` 형태로 저장.
- 초기엔 localStorage 또는 mock API. 추후 백엔드 교체.
- `/mypage/history/:chatId`에서 `summarySnapshot`을 함께 보여줘야 함 — **요약 데이터는 채팅 시점의 것을 저장.**

---

## 7. 인증

- `/signup`, `/login` 기본 페이지 제공.
- 로그아웃은 별도 페이지 없이 **모달/드롭다운**으로 처리.
- 인증 세션은 Zustand `authStore`, 토큰은 메모리 + (옵션) localStorage.
- 보호 라우트는 `<RequireAuth>` 래퍼 컴포넌트로.

---

## 8. 작업 시 체크리스트

새로운 기능을 추가할 때:
- [ ] mock과 real API 시그니처가 일치하는가?
- [ ] 서버 상태는 TanStack Query, 클라이언트 상태는 Zustand에 들어갔는가?
- [ ] 반응형(모바일/태블릿/데스크탑) 확인했는가?
- [ ] 리스트는 무한스크롤인가?
- [ ] 채팅 관련이면 token/done/error 3가지 경로를 모두 처리했는가?

폴더 구조나 라우트를 새로 만들 때는 **트리/예시를 먼저 보여주고 사용자 확인** 후 진행.

---

## 9. 아직 확정되지 않은 것 (사용자에게 물어볼 것)

- 실제 기업 요약 데이터 스펙 (필드 목록) — 받기 전엔 더미.
- 백엔드 SSE 엔드포인트 URL/인증 헤더.
- 디자인 레퍼런스 이미지 — 사용자가 별도 제공 예정.
- 앱 패키징 방식 (Capacitor / React Native Web / PWA) — 베이스 웹 완성 후 결정.
