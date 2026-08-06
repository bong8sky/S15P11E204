# 프로젝트 AI 요약 — 프론트 연동 가이드

게시물 작성 폼에서 GitHub 저장소를 고르면, 그 저장소의 README를 읽어 만든 요약을 바로 보여주고
게시물 저장 시 서버가 그 요약을 기록한다.

---

## 먼저 알아야 할 것

**`summary` 필드의 타입이 문자열에서 객체로 바뀐다.** 기존 코드가 깨지므로 이 문서의 타입으로 교체해야 한다.

```ts
// 기존
summary?: string

// 변경
summary?: RepoSummary | null
```

---

## 1. 저장소 선택 → 요약 미리보기

작성 폼에서 저장소를 고르는 순간 호출한다.

```
POST /api/posts/ai-summary/preview
Authorization: Bearer {access_token}
Content-Type: application/json

{ "github_url": "https://github.com/yoonseo-aa/finance-compare-app" }
```

**응답 (요약 생성됨)**

```json
{
  "status": "SUCCESS",
  "message": "요청에 성공하였습니다.",
  "data": {
    "one_liner": "금융 상품을 비교하고 사용자 프로필 기반으로 추천하는 웹 애플리케이션입니다.",
    "purpose": "금융감독원 API로 예적금 데이터를 받아 비교하고, 사용자의 선호 기간과 위험 성향에 맞는 상품을 추천한다.",
    "key_features": [
      "예적금 상품 목록·검색·상세 금리 옵션",
      "금융감독원 API 연동 데이터 갱신",
      "Kakao Maps 기반 근처 은행 검색",
      "개인화 대시보드와 상품 추천"
    ],
    "tech_stacks": ["Vue", "Python", "CSS", "JavaScript", "Django", "Chart.js", "Pinia"],
    "highlights": ["프론트/백엔드 분리 구조", "외부 API 4종 연동", "추천 알고리즘 내장"],
    "generated_at": "2026-08-06T11:11:21",
    "model": "gpt-5.5"
  }
}
```

**응답 (요약을 만들지 못함)**

```json
{ "status": "SUCCESS", "message": "요청에 성공하였습니다." }
```

공통 응답 래퍼가 `NON_NULL` 직렬화라 **`data` 키 자체가 빠진다.** `data: null`이 오는 게 아니다.
`const summary = res.data.data` 는 `undefined` 가 되므로, `if (!summary)` 로 판별하면 된다.

`data`가 없는 것은 **오류가 아니다.** 아래 경우 모두 여기로 온다.

- README가 없거나 너무 짧다 (공백 제외 200자 미만)
- 저장소가 비공개이거나 존재하지 않는다
- GitHub 주소 형식이 아니다
- LLM 호출이 실패했다

화면은 요약 영역을 **접기만** 하면 된다. 에러 토스트를 띄우지 않는다 — 사용자가 잘못한 게 아니다.

### 타입

```ts
export interface RepoSummary {
  one_liner: string
  purpose: string
  key_features: string[]
  tech_stacks: string[]
  highlights: string[]
  generated_at: string
  model: string
}
```

### 호출 예

```ts
export async function previewRepoSummary(githubUrl: string) {
  const { data } = await apiClient.post<ApiResponse<RepoSummary | null>>(
    '/api/posts/ai-summary/preview',
    { github_url: githubUrl },
    { timeout: 60_000 },   // 기본 타임아웃으로는 부족하다. 아래 참고
  )
  return data.data
}
```

### ⚠️ 반드시 지켜야 할 세 가지

**1. 응답이 5~15초 걸린다.** GitHub 왕복 2회 + LLM 호출이라 그렇다.
로딩 표시(스켈레톤·스피너)가 없으면 사용자는 멈춘 줄 안다.

**2. axios 기본 타임아웃을 넘긴다.** 프로젝트 공통 클라이언트의 타임아웃이 이보다 짧으면
정상 요청이 취소된다. 이 호출만 `timeout`을 따로 준다.

**3. 중복 클릭을 막는다.** 저장소를 연달아 바꾸면 요청이 쌓이고, **호출 한 번마다 과금된다.**
요청 중에는 선택을 잠그고, 이전 요청은 `AbortController`로 취소한다.

```ts
const controller = useRef<AbortController>()

async function handleSelectRepo(repo: GithubRepo) {
  controller.current?.abort()          // 앞선 요청 취소
  controller.current = new AbortController()
  setLoading(true)
  try {
    const result = await previewRepoSummary(repo.html_url, controller.current.signal)
    setSummary(result)                 // null이면 요약 영역 숨김
  } finally {
    setLoading(false)
  }
}
```

---

## 2. 게시물 작성

**요약을 보내지 않는다.** 평소대로 보내면 된다.

```
POST /api/posts

{
  "post_type": "PROJECT",
  "content": "...",
  "github_url": "https://github.com/yoonseo-aa/finance-compare-app",
  "tech_stacks": ["Django", "Vue"]
}
```

미리보기 때 서버가 같은 요약을 캐시에 넣어두고, 저장 시 `github_url` 로 찾아 기록한다.
사용자가 고칠 수 없는 값이라 프론트가 들고 있다가 되돌려보낼 이유가 없다.

**미리보기를 건너뛰면 요약이 저장되지 않는다.** 저장소를 고른 뒤 ①을 반드시 호출해야 한다.

캐시는 **1시간** 유지된다. 저장소를 고르고 한 시간 넘게 글을 쓰면 요약 없이 저장된다.
저장 시점에 다시 만들지 않는 이유는, 그러면 게시물 작성이 5~15초 멈추고 비용이
한 번 더 들기 때문이다.

---

## 3. 상세 화면 표시

```
GET /api/posts/{post_id}
```

응답의 `data.summary`가 위 `RepoSummary` 객체다. **요약이 없으면 키 자체가 없다**
(서버 전역 설정이 `non_null` 직렬화라 null 필드는 응답에서 빠진다).

```ts
const summary = post.summary
if (!summary) return null      // AI 요약 패널 자체를 렌더링하지 않음
```

각 항목이 화면의 어느 자리인지:

| 필드 | 화면 |
|---|---|
| `one_liner` | 한 줄 소개 |
| `purpose` | 주요 목적 |
| `key_features` | 핵심 기능 (체크 목록) |
| `tech_stacks` | 사용 기술 스택 (태그) |
| `highlights` | 프로젝트 특징 (체크 목록) |

배열이 빈 경우 해당 섹션은 숨긴다. 모델이 근거를 못 찾으면 빈 배열로 오는데,
없는 내용을 지어내지 않게 한 결과다.

`generated_at`·`model`은 화면에 쓰지 않아도 된다. "언제, 어느 모델로 만든 요약인지"를
나중에 판단하기 위한 값이다.

---

## 4. 기존 코드에서 지울 것

- `POST /api/posts/{post_id}/ai-summary` — 이 규약은 쓰지 않는다.
  요약은 작성 시점에 확정되고, 나중에 다시 만드는 기능은 없다
- `summary`를 문자열로 다루는 코드 전부 (표시·입력 폼)
- 게시물 작성 요청의 `summary` 필드 — **서버가 받지 않는다**

작성 폼에 있던 **"프로젝트 요약" 직접 입력칸도 없어진다.** 이 컬럼은 이제 AI가 만든
구조화 JSON 전용이다.

---

## 5. 동작 확인

로컬에서 백엔드가 떠 있으면 이 저장소로 확인할 수 있다.

```
https://github.com/yoonseo-aa/finance-compare-app
```

- README가 공백 제외 3,344자라 **요약이 나온다**
- `tech_stacks` 앞쪽 5개는 GitHub 언어 통계(`Vue, Python, CSS, JavaScript, Batchfile`),
  뒤는 모델이 README에서 찾은 라이브러리다

요약이 안 나오는 경우를 보려면 README가 거의 없는 저장소를 쓴다.

```
https://github.com/octocat/Hello-World
```

---

## 참고: 서버가 실패를 다루는 방식

| 상황 | 응답 |
|---|---|
| 정상 | `200` + 요약 객체 |
| README 부족·저장소 없음·LLM 실패 | `200` + `data` 키 없음 |
| `github_url` 누락 | `400` |
| 미인증 | `401` |

**요약을 못 만드는 것은 오류가 아니다.** 404나 500을 주면 프론트가 오류 분기를 만들어야 하는데,
정상적인 상태를 오류로 다루게 된다. 그래서 200 + 빈 `data` 로 통일했다.
