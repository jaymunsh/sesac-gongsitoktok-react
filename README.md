# 공시 톡톡 (Gongsi Toktok)

기업 공시 정보를 한눈에 확인하고, **공시 자료 기반 RAG 챗봇**과 대화할 수 있는 프론트엔드 서비스.

DART 공시 데이터 + LLM 기반 신뢰도 검증(CRAG)을 백엔드에서 처리하고, 본 프로젝트는 사용자와의 모든 상호작용 — 기업 상세 / 실시간 채팅 / 세션 만료 처리 / 채팅 기록 / 인증 — 을 담당합니다.

---

## 핵심 기능

- **메인 페이지** — 등록된 기업 그리드 + 실시간 환율 차트(USD/EUR/JPY/CNY ↔ KRW, 1주/1개월/3개월/6개월)
- **기업 상세** — DART 공시 요약 + 공시 자료 기반 챗봇 사이드 패널
- **공시 챗봇**
  - 백엔드 LLM 응답 + sourceContent(근거 본문) + groundedScore(신뢰도) 동봉
  - 30분 무활동 세션 만료 + 만료 모달(새 채팅 시작 / 마이페이지 이동 / 닫기)
  - 응답 실패 유형별 분기 처리 (4xx/5xx/UPSTREAM_TIMEOUT/네트워크 끊김 등)
  - 비로그인 사용자 진입 시 로그인 안내 + 로그인 후 원래 경로 복귀
- **마이페이지** — 날짜별 채팅 기록 그룹핑, 사이드 패널/풀스크린 모드, 기록 상세(읽기 전용)
- **인증** — 회원가입/로그인 + 메모리 access token + httpOnly refresh token + 401 자동 갱신 1회

---

## 기술 스택

| 영역 | 라이브러리 |
|---|---|
| Core | React 19 + TypeScript |
| Build | Vite 8 |
| Styling | Tailwind CSS v4 |
| Routing | React Router v7 (`createBrowserRouter`) |
| 서버 상태 | TanStack Query v5 |
| 클라이언트 상태 | Zustand v5 |
| HTTP | Axios |
| Chart | Recharts |

상세 폴더 구조 및 디자인 토큰은 [`STRUCTURE.md`](./STRUCTURE.md) 참고.

---

## 시작하기

### 요구사항
- Node.js 20+
- 백엔드 서버 (Spring Boot, 기본 `localhost:8080`)
- 챗봇 백엔드 (FastAPI, Spring을 통한 프록시 호출)

### 설치 및 실행
```bash
npm install
npm run dev          # 개발 서버 (기본 http://localhost:5173)
npm run build        # 프로덕션 빌드 (tsc + vite build)
npm run preview      # 빌드 결과 로컬 미리보기
npm run lint         # ESLint
```

### 백엔드 연결
- 기본 API 호스트는 `src/services/api.ts`의 `BASE_URL` 상수.
- 다른 IP의 백엔드를 쓰려면 해당 라인을 수정하거나, 추후 `.env.local` + `VITE_API_BASE_URL`로 추출.
- 환율 데이터는 `vite.config.ts`의 `/frankfurter` 프록시를 통해 [frankfurter.app](https://frankfurter.app) 호출 (별도 키 불필요).

---

## 라우트

| 경로 | 페이지 | 보호 |
|---|---|---|
| `/` | 메인 그리드 + 환율 차트 | — |
| `/company/:corpCode` | 기업 상세 + 챗봇 패널 | — (챗봇은 로그인 필요) |
| `/login` | 로그인 | — |
| `/signup` | 회원가입 | — |
| `/mypage` | 채팅 기록 대시보드 | ✓ |
| `/mypage/history/:roomId` | 채팅 기록 상세 (읽기 전용) | ✓ |
| `/error` | 전역 오류 페이지 (5xx 인터셉터 진입점) | — |

`ProtectedRoute`는 `isAuthChecked`(세션 복원 완료) 가 true가 될 때까지 대기 → 새로고침 시 false flicker로 `/login`에 튕기는 버그 방지.

---

## 백엔드 연동 개요

- **Spring Boot** (REST + 인증) — 회원/세션/공시 메타 / DART 데이터 조회
- **FastAPI** (Spring을 통해 호출) — LLM 추론 + RAG + CRAG 검증
- 챗봇 API는 별도 axios 인스턴스 `chatApi` 사용 — LLM 추론 시간을 고려한 95초 타임아웃 + 어떤 에러도 전역 인터셉터의 페이지 이동을 일으키지 않음 (사용자 입력 보존)

상세 정책은 `src/services/api.ts`, `src/services/chat.ts`의 헤더 코멘트 참고.

---

## 문서

- [`CLAUDE.md`](./CLAUDE.md) — 프로젝트 개발 가이드 (디자인 시스템, 채팅 SSE 프로토콜, 체크리스트)
- [`STRUCTURE.md`](./STRUCTURE.md) — 폴더 구조, 컬러 팔레트, 라우트 매핑
- [`docs/troubleshooting.md`](./docs/troubleshooting.md) — 운영 중 발견된 이슈 모음 (증상 / 원인 / 해결)
- [`보완필요.md`](./보완필요.md) — 백로그 / TODO

---

## 라이선스

내부 프로젝트. 외부 공개 시 별도 결정.
