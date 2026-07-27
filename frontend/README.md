# Hello World Frontend

개발자 SNS "Hello World" 프론트엔드.
React 19 · TypeScript · Vite · react-router-dom v7 · TanStack Query v5 · Zustand · axios · @stomp/stompjs

---

## 개발 시작 전 읽기

**Node만 있으면 바로 실행됩니다.**

### 0. 사전 준비물
- **Node.js 22 LTS** (Vite 8 최소 요구: 20.19+ / 22.12+ — `node -v`로 확인)
- API 연동 기능을 개발할 때는 **백엔드 로컬 서버**(http://localhost:8080)가 떠 있어야 합니다 → [`../backend/README.md`](../backend/README.md) 순서대로 세팅

### 1. 설치 · 실행

```bash
cd frontend
npm install
npm run dev        # 개발 서버 (http://localhost:5173)
```

기타 명령어:

```bash
npm run build      # tsc -b && vite build — 타입 에러가 있으면 빌드 실패
npm run lint       # oxlint
npm run preview    # 빌드 결과물 로컬 확인
```

### 2. 환경변수

현재는 환경변수 없이 실행됩니다. API 연동이 시작되면:
- 루트에 `.env` 파일을 만들고 `VITE_API_BASE_URL=http://localhost:8080` 형태로 작성합니다.
- **`.env`는 절대 커밋하지 않습니다.** 양식은 `.env.example`로 공유합니다.
- 코드에서는 `import.meta.env.VITE_*`로만 읽습니다. API 주소 등을 하드코딩하지 마세요.

### 3. 🔴 코드 작성 전 필독 문서
- 이 폴더의 **`CLAUDE.md`** — AI/사람 공통 필수 규칙 (토큰 저장 위치, axios 인스턴스, 전역 WebSocket, 폴더 구조). AI 코딩 툴을 쓸 때도 이 파일을 먼저 읽게 하세요.
- 팀 노션의 **기능명세서 · 시퀀스 다이어그램 · API 명세** — 화면 동작과 API 규약의 정본

---

## 프로젝트 구조 (features 중심)

```
src/
├── api/            # 공통 axios 인스턴스(client.ts) + 공통 타입
├── socket/         # 전역 STOMP 클라이언트, 구독 관리
├── stores/         # Zustand (accessToken, 뱃지 등 클라이언트 전역 상태)
├── features/       # 도메인별 구현 — auth / feed / chat / profile / notification / search
├── components/     # 2개 이상 feature가 쓰는 공용 컴포넌트
├── hooks/          # 공용 훅
├── pages/          # 라우트 단위 페이지 (조립만 담당)
└── router.tsx
```

상세 배치 규칙은 `CLAUDE.md`의 "폴더 구조" 참고. **새 기능은 담당 도메인의 `features/` 폴더 안에서 작업하세요.**

---

## 핵심 개발 규칙 (요약)

- Access Token은 **메모리(Zustand)에만** — localStorage 금지
- API 호출은 **공통 axios 인스턴스만** (401 재발급 인터셉터 포함)
- 서버 상태는 TanStack Query / 클라이언트 상태는 Zustand
- WebSocket 연결은 **앱 전역 1개** — 방 topic 구독만 입퇴장에 따라 변경
- 서버 JSON은 snake_case + `ApiResponse` 래퍼 그대로 타입 정의

---

## 브랜치 / 커밋 규칙

- 브랜치: `master`(배포) / `develop`(통합) / `feature/{도메인}-{기능}` (예: `feature/auth-login`)
- 커밋: `타입: 내용` (타입 = feat/fix/refactor/docs/test/chore)
  - 예: `feat: 로그인 폼 및 토큰 재발급 인터셉터 구현`
- PR은 `develop`으로, 최소 1인 리뷰 후 머지
