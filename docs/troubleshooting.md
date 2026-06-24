# 공시 톡톡 — 트러블슈팅 정리

블로그 정리용 초안. 각 항목은 **증상 → 원인 → 해결** 순으로 정리. 코드 위치는 GitHub blob 링크가 아닌 파일 경로 + 라인 번호로만 남김 (이후 PR 머지 후 영구 링크 매핑).

---

## 1. 채팅 중 내가 보낸 질문 말풍선이 가끔 사라진다

### 증상
- 챗봇과 대화 도중 본인이 방금 입력한 user 말풍선만 화면에서 갑자기 사라짐.
- 새로고침하면 그 질문이 다시 나타남 (= 서버에는 정상 저장됨).
- 특히 답변 대기 중 다른 탭을 보다가 돌아왔을 때 자주 재현.

### 원인
`CompanyPage.tsx`의 `roomEnvelope` 쿼리에 `refetchOnWindowFocus: true` + `staleTime: 0`이 걸려 있어 윈도우 포커스 이벤트마다 서버 히스토리를 다시 받아온다. 그런데 hydrate effect가 refetch 응답이 올 때마다 무조건 `hydrateRoom(roomId, timeline)`을 호출하고, 해당 zustand 액션이 `messages` 배열을 **통째로 교체**한다.

따라서 다음과 같은 race가 발생:

1. 유저가 질문 입력 → 낙관적으로 `addMessage(userMsg)` → store에 새 user 말풍선
2. `/continue` mutation 응답 대기 (LLM 추론 + 검증으로 수 초~수십 초 소요)
3. 그 사이 탭 포커스가 바뀌면 `roomEnvelope`가 자동 refetch
4. 백엔드는 진행 중인 턴을 아직 영속화하지 않은 상태 → **이전** timeline 반환
5. effect가 `hydrateRoom(roomId, OLD timeline)` 호출 → store가 옛 상태로 덮여 user 말풍선 증발
6. mutation 응답 도착 → assistant 메시지만 append → "내 질문 없이 답변만 있는" 화면
7. 새로고침하면 그 사이 백엔드가 턴을 영속화한 상태이므로 정상 복구

### 해결
hydrate 발동을 두 경우로만 제한:

- 방이 바뀐 경우 (`storeRoomId !== envelope.roomId`) — 첫 진입/다른 방 전환
- 서버 timeline이 로컬보다 **긴** 경우 (다른 탭에서 보낸 turn 합류 등)

서버가 로컬보다 짧거나 같은 경우(= refetch 시점에 in-flight 메시지가 아직 서버에 안 박혀 있음)에는 hydrate를 건너뛰고 로컬 store를 신뢰. 자동 `openChat()`도 새 방 진입 시에만 호출하여, 사용자가 닫아둔 패널이 refetch 때문에 다시 튀어나오는 부수 효과도 차단.

→ `src/pages/CompanyPage.tsx`의 `useEffect([activeRoom, roomEnvelope, ...])` 분기에 길이 비교 가드 추가.

---

## 2. 기업 정보 로딩 실패 시 corpCode 숫자가 화면에 노출됨

### 증상
- `/company/00126380` 같은 URL 접근 시, 백엔드 호출이 실패하면 헤더에 기업명 대신 `00126380` 8자리 코드가, 로고 자리에는 "00" 두 글자가 노출.
- 본문(공시 요약) 영역은 비어있고 사용자에게 에러 표시도 없음.

(개발 환경에서 `BASE_URL` 하드코딩된 IP가 바뀌어 모든 API가 connection refused로 떨어졌을 때 처음 발견.)

### 원인
`CompanyPage.tsx`의 폴백 처리가 너무 거칠었음:

```ts
const corpName = detail?.corpName ?? corpCode;   // corpCode가 그대로 노출
// 로고: corpName.slice(0, 2)             // "00"
// 요약: detail ? <CompanySummary /> : null  // 에러 시 무음
```

`useQuery`가 노출하는 `isError` 분기를 따로 처리하지 않아, 사용자는 깨진 화면만 보게 됨.

### 해결
- `useQuery`에서 `isError`, `refetch` 추가 destructure
- `isError` 분기를 본문 최상단에 두고 인라인 에러 카드 렌더 ("기업 정보를 불러올 수 없어요" + [메인으로] / [다시 시도])
- 채팅 패널 3종(데스크탑/풀스크린/모바일) 렌더 조건에 `!isError` 추가 — 에러 상태에서 챗봇 진입 자체 차단

5xx 에러는 전역 axios 인터셉터가 `/error` 페이지로 자동 이동시키므로 페이지 로컬에서 처리할 필요 없음. 페이지가 잡아야 하는 케이스는 4xx(404 등)와 네트워크 끊김.

→ `src/pages/CompanyPage.tsx`의 `useQuery({queryKey: ['companyDetail', corpCode]})` 분기 추가.

---

## 3. 페이지 진입 초기에 corpCode가 잠깐 깜빡임

### 증상
- 정상 로딩 케이스에서도, 데이터 도착 직전 ms 단위로 헤더에 corpCode 코드 + 로고 자리에 "00"이 깜빡 보임.
- 본문은 skeleton pulse가 잘 표시되는데 헤더는 폴백 텍스트가 그대로 노출되어 부조화.

### 원인
기존 `isLoading` 분기가 공시 요약 영역에만 걸려 있었고, 헤더(기업명 + 채팅 버튼)는 `isLoading`과 무관하게 즉시 렌더링되며 `detail?.corpName ?? corpCode` 폴백을 그대로 그렸음.

### 해결
- `isLoading` 분기를 본문 전체 최상단으로 끌어올림
- 로딩 중에는 헤더/요약/채팅 버튼을 모두 숨기고 페이지 중앙에 스피너 + "기업 정보 불러오는 중..." 만 표시
- 채팅 패널 렌더 조건에도 `!isLoading` 추가 — 로딩 중 챗봇이 corpCode를 자신의 헤더에 띄우는 케이스 차단

→ `src/pages/CompanyPage.tsx`의 본문 최상단 분기 재배치.

---

## 4. 30분 만료 모달이 사용자 의사 없이 자동으로 닫힘

### 증상
- 30분 무활동으로 세션이 만료되면 모달이 뜨고 "3 → 2 → 1초 후 자동으로 닫힙니다" 카운트다운 후 패널이 닫혀버림.
- 사용자가 아직 모달 내용도 못 읽었는데 사라지거나, 마이페이지 기록을 보고 싶었는데 그냥 닫혀 당황스러움.

### 원인
초기 구현이 만료 알림을 토스트성 자동 닫힘으로 잡았음. UX 의도가 모호 — "패널 닫기"가 만료 시 유일한 합리적 행동이 아님에도 강제됨.

### 해결
- 카운트다운 effect와 `closeIn` state 제거
- 모달은 사용자 명시적 선택까지 떠 있도록 변경
- 액션 버튼 3종:
  - **새 채팅 시작** (primary) — 같은 회사로 새 채팅 즉시 진입
  - **마이페이지에서 확인** (secondary) — 만료된 대화는 마이페이지 기록에서 다시 볼 수 있으니 그쪽으로 이동
  - **그냥 닫기** (tertiary text) — 단순 패널 닫기 (기존 동작 보존용)
- 410 트리거(서버 만료)와 30분 타이머 트리거 모두 동일한 모달로 통합 → 분기 ref 제거

→ `src/components/ChatPanel.tsx`의 만료 모달 마크업 및 액션 핸들러 재구성.

---

## 5. 만료 모달의 "새 채팅 시작"이 즉시 모달을 재오픈하는 race

### 증상
- (위 4번 작업 직후) "새 채팅 시작" 클릭 시 모달이 한 번 닫혔다가 즉시 다시 열림 → 사용자가 도저히 빠져나갈 수 없음.

### 원인
이전 자동 카운트다운이 어떻게든 모달을 닫아주던 코드 경로가 사라지면서 잠복 버그가 노출됨.

이벤트 흐름:
1. 사용자가 "새 채팅 시작" 클릭 → `setShowExpireNotice(false)` + `onStartFresh()` 호출
2. 부모 `CompanyPage`가 `setInitialLastActiveAt(null)` 호출 → prop 변경
3. 같은 render cycle 후 effect 실행 순서:
   - `setLastActiveAt(initialLastActiveAt)` 가 먼저 실행되지만, **새 state는 다음 render부터 적용** → 이번 effect 실행 시점의 closure 안의 `lastActiveAt`은 여전히 옛 값
4. 다음 effect 검사: `secondsLeft === 0 && !showExpireNotice && !isExpired && lastActiveAt !== null` → 모두 true → `setShowExpireNotice(true)` 호출 → 모달 재오픈

### 해결
`lastNotifiedActiveAtRef` ref를 두고 "이번 `lastActiveAt`에 대해 모달을 이미 띄웠다"를 기록. effect 조건에 `lastNotifiedActiveAtRef.current !== lastActiveAt` 추가하여 같은 만료 사이클에서 모달이 두 번 뜨지 않게 가드.

→ `src/components/ChatPanel.tsx`의 만료 알림 effect.

---

## 6. 만료 모달 "새 채팅 시작"이 헤더의 "새 채팅" 버튼 흐름과 달라 서버측 정리 누락

### 증상
- "새 채팅 시작" 클릭 후 클라이언트는 빈 패널로 돌아오지만, 직후의 `activeRoom` refetch가 같은 만료된 방을 다시 끌어와 만료 상태가 복원될 수 있음 (백엔드가 방을 명시적으로 닫지 않은 상태이기 때문).

### 원인
헤더에 있는 기존 "새 채팅" 버튼(`handleNewChatConfirm`)은 `closeRoom` API로 서버측 방을 닫고 → `onStartFresh`로 클라이언트 세션 리셋하는 2단계 흐름이지만, 새로 만든 만료 모달의 "새 채팅 시작"은 `onStartFresh`만 호출.

### 해결
`handleExpireStartFresh`를 async로 바꾸고 헤더 흐름과 동일하게 `closeMutation.mutateAsync(roomId)` 호출 후 `onStartFresh`. 410 등 서버측이 이미 닫은 케이스는 close 호출이 에러로 떨어져도 try/catch로 무시. mutation 진행 중에는 세 액션 버튼 모두 disabled + "준비 중..." 로딩 라벨.

→ `src/components/ChatPanel.tsx`의 `handleExpireStartFresh`.

---

## 7. 챗봇 에러 처리가 "응답 있는 에러"와 "응답 없는 에러"를 구분하지 않음

(직전 commit `125980c`)

### 증상
- 챗봇 답변 도중 에러가 나면 무조건 "서버 오류가 발생했습니다" assistant 메시지가 박히고, 사용자가 입력한 질문도 영영 못 알아봄.
- 특히 axios timeout이나 네트워크 끊김 케이스에서 백엔드는 이미 답변을 영속화했어도 프론트에 안내가 없어, 사용자가 새로고침하면 답변이 멀쩡히 떠 있는 경우가 생김.

### 원인
- 에러 분기가 단일 `else` 였음 — status·code·response 유무 무관하게 동일 메시지
- 낙관적으로 추가된 user 말풍선 롤백/유지 정책 부재
- 사용자가 입력한 텍스트 복원 안 됨

### 해결
에러를 두 분류로 갈라 처리:

| 케이스 | 백엔드 영속화 여부 | 처리 |
|---|---|---|
| 응답 있는 에러 (4xx/5xx) | 명확히 안 됨 | user 말풍선 롤백 + 입력창에 원문 복원 + 친절 모달 |
| 응답 없는 에러 (axios timeout / network) | 알 수 없음 | user 말풍선 유지 + 입력창 비움 + 모달에 "처리됐을 수 있어요" 안내 |

- 신규 `ChatErrorModal.tsx` — `code` 별 친절 메시지 매핑(`UPSTREAM_TIMEOUT` / `CONTENT_FILTERED` 등) + traceId 클립보드 복사 (운영자 신고 받을 때 사용)
- `removeMessage(id)` 액션 추가 — 단건 메시지 단위 롤백
- 410 (서버 만료)은 별도 분기 — 만료 모달 흐름으로 위임

→ `src/components/ChatErrorModal.tsx` (신규), `src/components/ChatPanel.tsx`의 `sendMutation.onError`, `src/store/chatStore.ts`의 `removeMessage` 추가.

---

## 8. 비로그인 사용자가 챗봇을 누르면 그냥 동작 안 함 + 로그인 후 메인으로 튕김

(직전 commit `a151347`)

### 증상
- 비로그인 상태로 `/company/:corpCode` 진입 → "무엇이든 물어보세요" 버튼을 눌러도 아무 반응 없음 (인증 게이트가 `chatAuthReady`로 막아둠).
- 로그인 페이지로 어렵게 이동해서 로그인하면 메인페이지로 튕겨, 사용자가 원래 보던 회사 상세로 돌아오려면 다시 검색해야 함.

### 원인
- 챗봇 버튼 클릭 핸들러가 단순히 `openChat()`만 호출 — 비로그인 사용자에게 안내 없음
- 로그인 성공 후 무조건 `navigate('/')` — 진입 의도가 다른 페이지였음을 무시

### 해결
- 신규 `LoginRequiredModal.tsx` — 비로그인 상태에서 챗봇 버튼 클릭 시 안내 모달 ("로그인이 필요한 서비스에요" + [로그인] / [취소])
- `[로그인]` 클릭 시 `navigate('/login', { state: { from: location.pathname + location.search } })` — 원래 경로를 state로 전달
- `LoginPage`에서 `location.state.from`을 받아 로그인 성공 후 `navigate(from, { replace: true })` — 진입했던 회사 상세로 자동 복귀. `replace: true`로 history 오염 방지.

→ `src/components/LoginRequiredModal.tsx` (신규), `src/pages/CompanyPage.tsx`의 챗봇 버튼 핸들러, `src/pages/LoginPage.tsx`의 로그인 성공 후 navigate.

---

## 9. 만료 모달 "그냥 닫기" 후 챗봇 다시 열면 정상 세션처럼 마운트됨

### 증상
- 30분 만료 모달에서 "그냥 닫기" 클릭 → 채팅 패널이 닫힘
- 다시 "무엇이든 물어보세요" 버튼을 누르면 마치 정상 세션인 것처럼 fresh 채팅 패널이 마운트
- 질문을 입력하면 그제서야 서버가 410을 반환 → 만료 모달이 다시 뜸 → 사용자 입장에선 "왜 방금 멀쩡해 보였는데?" 혼란

### 원인
"그냥 닫기" 핸들러(`handleExpireDismiss`)가 `onExpire?.()`를 호출하고, `CompanyPage` 측의 `onExpire` 매핑이 `handleCloseChat` — 즉 단순 패널 닫기. 만료 상태를 가리키는 `isExpiredMode` state는 그대로 false 유지. 따라서 다시 챗봇을 열 때 ChatPanel이 `isExpired={false}` 로 마운트되어 정상 세션 UI로 노출됨.

### 해결
`CompanyPage`에 신규 핸들러 `handleExpireDismiss` 추가:
- `setIsExpiredMode(true)` ← 핵심
- `closeChat()` + `setIsFullscreen(false)` — 기존 동작 보존

세 ChatPanel 인스턴스의 `onExpire`를 `handleCloseChat` → `handleExpireDismiss`로 교체.

다시 챗봇 버튼 누르면 `isExpired={true}`로 마운트 → 기존 만료 배너 + 입력 disabled UI 그대로 재사용 (만료된 URL로 직접 진입한 케이스와 동일 코드 경로). 만료 모달은 `lastNotifiedActiveAtRef` 가드(5번 항목) 때문에 같은 `lastActiveAt`에 대해 다시 뜨지 않음.

→ `src/pages/CompanyPage.tsx` 의 신규 `handleExpireDismiss` + 3개 `onExpire` 매핑 교체.

---

## 10. "새 채팅 시작" 직후 옛 만료 채팅이 살아 돌아오는 경합

### 증상
- 만료 모달의 "새 채팅 시작" 또는 헤더 "새 채팅" 버튼 클릭 후, 잠깐 깨끗해졌다가 옛 (만료된) 채팅 내용이 다시 나타나는 경우.
- 흔하진 않지만, close API 호출이 실패한 케이스나 백엔드 read-after-write 지연이 있을 때 재현 가능.

### 원인
`handleStartFresh` 가 `closeMutation` 후 `invalidateQueries(['activeRoom'])` 만 호출. invalidate 는 refetch 를 트리거하는 신호일 뿐 캐시값을 즉시 비우지 않으므로:

- close 가 실패해서 catch 로 넘어가도 `onStartFresh` 는 진행 (현재 의도된 디자인) → invalidate 후 refetch 가 옛 만료 방을 그대로 반환 → `roomEnvelope` 도 다시 받아옴 → `serverMessages.length > localMessages.length(=0)` 조건에 걸려 hydrate 가 옛 메시지를 복원 + `isExpiredMode=true` 설정.
- close 가 성공해도 백엔드가 read-replica 사용 등으로 직후 `getActiveRoom` 이 옛 방을 잠깐 더 반환할 가능성.

### 해결
`handleStartFresh` 에서 invalidate 직전에 `setQueryData` 로 캐시를 명시적으로 null 로 박음:

```ts
queryClient.setQueryData(['activeRoom', corpCode], null);
queryClient.removeQueries({ queryKey: ['roomEnvelope'] });
queryClient.invalidateQueries({ queryKey: ['activeRoom', corpCode] });
```

- hydrate effect 가 즉시 null 분기로 진입해 깨끗한 빈 상태 진입
- 이후 refetch 가 백엔드 사실로 자연스럽게 자가복구 — close 가 정말 실패해서 방이 살아있으면 다음 focus 등에서 보일 수 있지만 그건 백엔드 사실의 정직한 반영이라 무해

같은 함수가 헤더 "새 채팅" + 만료 모달 + 만료 배너 3개 진입점을 모두 처리하므로 한 곳 수정으로 전체 적용.

→ `src/pages/CompanyPage.tsx` 의 `handleStartFresh`.

---

## 부록: 운영중에는 안 발생하지만 개발 환경에서 자주 마주친 이슈

### API 호스트 IP 하드코딩으로 인한 dev 환경 호출 실패

- `src/services/api.ts`의 `BASE_URL`이 LAN IP 문자열로 하드코딩되어 있어 (`http://192.168.100.48:8080`), 노트북 IP가 바뀌면 모든 API가 connection refused.
- 운영 배포에선 도메인 기반이라 발생 안 함. 개발 편의를 위해선 `.env.local` + `VITE_API_BASE_URL` 또는 vite proxy(`/api`) 도입 고려.

위 2번 이슈(인라인 에러 카드)가 이 케이스를 사용자가 봤을 때의 UX를 보호.
