# CLAUDE.md — Hello World 프론트엔드 AI 코딩 규칙

이 파일은 코드를 생성/수정하기 전에 **반드시 먼저 읽는다.** 아래 규칙을 어기는 코드는 생성하지 않는다.
설계 근거(기능명세서·시퀀스 다이어그램·API 명세)는 팀 Notion에서 관리한다. 규칙이 충돌하면 이 파일과 공통 API 규약서가 우선한다.

## 언어
- 항상 한국어로 답한다. 코드 주석과 설명도 한국어로 작성한다.

## 프로젝트 개요
개발자 SNS "Hello World"의 프론트엔드.
React 19 / TypeScript / Vite / react-router-dom v7 / TanStack Query v5 / Zustand / axios / @stomp/stompjs / oxlint.

## 명령어
```bash
npm run dev      # 개발 서버
npm run build    # tsc -b && vite build (타입 에러 시 빌드 실패)
npm run lint     # oxlint
```

## 절대 규칙 (위반 금지)

1. **Access Token은 메모리(Zustand 스토어)에만 둔다.** localStorage/sessionStorage 저장 금지. Refresh Token은 HttpOnly 쿠키라 JS로 접근할 수 없고, 접근을 시도하는 코드도 쓰지 않는다.
2. **모든 API 호출은 공통 axios 인스턴스로만 한다.** 컴포넌트에서 `axios.get(...)`/`fetch(...)` 직접 호출 금지. 공통 인스턴스에는 다음이 설정돼 있어야 한다:
   - `withCredentials: true` (Refresh 쿠키 자동 첨부 — 크로스 도메인 배포 전제)
   - `Authorization: Bearer <accessToken>` 자동 첨부
   - 401 응답 시 재발급 → 원 요청 자동 재시도 인터셉터. **진행 중인 재발급은 공유 Promise 1개로 합친다** (동시 401 시 중복 재발급 → 강제 로그아웃 버그 방지)
3. **서버 응답 규약을 따른다.** 모든 응답은 `ApiResponse` 래퍼: 성공 `{ status: "SUCCESS", message, data }` / 에러 `{ status: "ERROR", code, message }`. JSON 필드는 **snake_case**이며, API 타입 정의도 서버 응답 그대로 snake_case로 작성한다 (`is_liked`, `like_count`, `follower_count` 등). 임의 camelCase 변환 레이어를 만들지 않는다.
4. **서버 상태는 TanStack Query, 클라이언트 전역 상태는 Zustand.** `useEffect` + `useState`로 API 데이터를 직접 관리하지 않는다. 서버 데이터를 Zustand에 복사해 두지 않는다.
5. **WebSocket 연결은 앱 전역 1개.** `@stomp/stompjs` 클라이언트를 로그인 직후 수립(CONNECT 프레임 헤더에 Access Token)하고 개인 큐(`/user/queue/...`)를 즉시 구독, 로그아웃까지 유지한다. 채팅방 topic(`/topic/room/{id}`)만 입장/퇴장에 따라 구독/해제한다. 컴포넌트나 페이지 단위로 연결을 새로 만들지 않는다.
6. **민감정보 하드코딩 금지.** API 주소 등 환경별 값은 `import.meta.env.VITE_*`로 주입한다. `.env` 파일은 커밋하지 않는다 (`.env.example`만 커밋).

## 폴더 구조 (features 중심)

기능명세서 epic = `features/` 폴더 = 담당자 단위. 백엔드 도메인 패키지와 1:1로 맞춘다.

```
src/
├── api/
│   ├── client.ts              # 공통 axios 인스턴스 + 401 재발급 인터셉터 (공유 Promise)
│   └── types.ts               # ApiResponse<T>, 페이지네이션 공통 타입
├── socket/
│   ├── stompClient.ts         # 전역 STOMP 클라이언트 (연결/해제/재연결 백오프)
│   └── useSubscription.ts     # 방 topic 구독/해제 훅
├── stores/
│   ├── useAuthStore.ts        # accessToken (메모리 보관)
│   └── useBadgeStore.ts       # DM·알림 안읽음 뱃지
├── features/                  # 도메인별 — api.ts / types.ts / hooks.ts / components/
│   ├── auth/                  #   로그인·회원가입·비밀번호 찾기
│   ├── feed/                  #   피드·게시글·댓글·좋아요·스크랩
│   ├── chat/                  #   대화 목록·채팅방·메시지
│   ├── profile/               #   프로필·팔로우·GitHub 연동
│   ├── notification/          #   알림 목록·실시간 토스트
│   └── search/                #   통합 검색
├── components/                # 2개 이상 feature가 쓰는 것만 (Avatar, Modal, InfiniteScroll...)
├── hooks/                     # 공용 훅 (useDebounce, useIntersectionObserver...)
├── pages/                     # 라우트 1개 = 파일 1개
└── router.tsx                 # createBrowserRouter 라우트 정의
```

배치 규칙:
- **pages는 조립, features는 구현.** 페이지 컴포넌트는 feature 컴포넌트를 배치만 하고 로직을 갖지 않는다.
- **components/ 승격은 두 번째 사용처가 생겼을 때.** 처음엔 feature 안에 만들고, 다른 feature가 실제로 필요로 할 때 올린다.
- **api/·socket/·stores/는 공유 인프라.** 특정 feature에 넣지 않는다. 도메인별 API 함수는 해당 feature의 `api.ts`에 둔다.
- **개인 큐 메시지 핸들링은 `socket/`에 두고 각 feature가 콜백을 등록한다.** chat과 notification이 개인 큐 하나를 payload 종류로 분기해 같이 쓰기 때문.

새 기능은 해당 도메인 폴더 안에 만든다. 구조 변경이 필요하면 임의로 바꾸지 말고 팀과 합의한다.

## 확정된 UX 패턴 (명세 기준)

- **낙관적 업데이트**: 좋아요/팔로우 토글, 댓글 작성, 채팅 메시지 전송은 응답 전 UI 즉시 반영, 실패 시 롤백(+재전송 옵션). TanStack Query의 `onMutate`/`onError` 롤백 패턴 사용.
- **무한 스크롤 페이지 크기**: 피드 10 / 댓글 5 / 채팅 메시지·채팅방 목록·팔로워 목록 20. `useInfiniteQuery` 사용.
- **채팅 재연결**: 지수 백오프(1s→2s→4s...) 최대 5회. 재연결 성공 시 재구독 + 마지막 수신 메시지 ID 이후를 REST로 갭 복구. 5회 실패 시 "연결에 실패했습니다. 새로고침 해주세요" 안내.
- **뱃지 동기화**: DM·알림 뱃지는 개인 큐 push로 증가, 방 입장/읽음 처리 시 로컬 상태 갱신으로 감소.

## 네이밍
- 컴포넌트 PascalCase (`PostCard.tsx`) / 훅 `use~` camelCase / 상수 UPPER_SNAKE.
- API 함수: HTTP 동사 기반 (`getPosts`, `createPost`, `toggleLike`).
- Zustand 스토어: `use~Store` (`useAuthStore`).
- 타입: 요청 `~Request` / 응답 `~Response`.

## 코드 생성 시 체크리스트 (스스로 확인)
- [ ] 토큰을 localStorage에 넣지 않았는가
- [ ] 공통 axios 인스턴스를 썼는가 (직접 fetch/axios 호출 없는가)
- [ ] API 타입이 snake_case + ApiResponse 래퍼 기준인가
- [ ] 서버 데이터를 TanStack Query로 관리하는가 (useEffect fetch 없는가)
- [ ] WebSocket 연결을 새로 만들지 않고 전역 클라이언트를 썼는가
- [ ] 새 코드가 올바른 도메인 폴더에 있는가

## 확실하지 않을 때
스택·구조·규약이 모호하면 임의로 정하지 말고 사람에게 묻는다. 특히 새 라이브러리 추가, 라우트 URL 설계, 공통 컴포넌트/스토어 구조 변경은 확인받는다.
