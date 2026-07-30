import { delay, http, HttpResponse, passthrough } from 'msw'
import type { PostCreateRequest } from '@/features/feed/types'

/**
 * msw 핸들러 — 개발/테스트 전용, 프로덕션 번들 제외 (main.tsx의 DEV 가드).
 *
 * 여기 있는 API들은 백엔드에 아직 없다. 계약(URL·필드)은 시퀀스 다이어그램 기준의
 * **임시안**이며, 백엔드가 실제로 구현할 때 팀과 합의해 이 파일과
 * features/feed/types.ts·api.ts를 함께 고쳐야 한다.
 * 응답은 실서버와 동일하게 ApiResponse 래퍼 + snake_case (CLAUDE.md 규칙 3·7).
 */

/** 업로드된 목 파일 저장소. 메모리에만 있어 새로고침하면 사라진다 — 목 게시물도 함께 휘발되므로 감수. */
const uploadedFiles = new Map<string, File>()

let nextPostId = 1000

// ── github: 연동 계정의 저장소 목록 ─────────────────────────────

const MOCK_REPOS = [
  {
    repo_id: 1,
    name: 'hello-world-frontend',
    full_name: 'devplay/hello-world-frontend',
    html_url: 'https://github.com/devplay/hello-world-frontend',
    description: '개발자 SNS Hello World 프론트엔드',
    language: 'TypeScript',
    updated_at: '2026-07-27T09:12:00Z',
  },
  {
    repo_id: 2,
    name: 'hello-world-backend',
    full_name: 'devplay/hello-world-backend',
    html_url: 'https://github.com/devplay/hello-world-backend',
    description: '개발자 SNS Hello World 백엔드 API 서버',
    language: 'Java',
    updated_at: '2026-07-26T18:40:00Z',
  },
  {
    repo_id: 3,
    name: 'portfolio-site',
    full_name: 'devplay/portfolio-site',
    html_url: 'https://github.com/devplay/portfolio-site',
    description: '개인 포트폴리오 · Vercel 배포',
    language: 'TypeScript',
    updated_at: '2026-07-20T11:03:00Z',
  },
  {
    repo_id: 4,
    name: 'algo-study',
    full_name: 'devplay/algo-study',
    html_url: 'https://github.com/devplay/algo-study',
    description: '알고리즘 스터디 풀이 모음',
    language: 'Python',
    updated_at: '2026-07-18T21:55:00Z',
  },
  {
    repo_id: 5,
    name: 'chat-server-poc',
    full_name: 'devplay/chat-server-poc',
    html_url: 'https://github.com/devplay/chat-server-poc',
    description: 'STOMP 채팅 서버 PoC',
    language: 'Java',
    updated_at: '2026-07-10T08:20:00Z',
  },
  {
    repo_id: 6,
    name: 'dotfiles',
    full_name: 'devplay/dotfiles',
    html_url: 'https://github.com/devplay/dotfiles',
    description: null,
    language: 'Shell',
    updated_at: '2026-06-30T14:00:00Z',
  },
]

// ── post 분석: 저장소 이름 → README·기술 스택 (결정적 응답) ─────────

const DEFAULT_ANALYSIS = {
  readme: '# 프로젝트\n\nGitHub 저장소 분석으로 가져온 README입니다. 내용을 자유롭게 수정하세요.',
  tech_stacks: ['React', 'TypeScript'],
}

const ANALYSIS_BY_REPO: Record<string, typeof DEFAULT_ANALYSIS> = {
  'hello-world-frontend': {
    readme: [
      '# Hello World Frontend',
      '',
      '개발자 SNS **Hello World**의 프론트엔드입니다.',
      '',
      '## 기술 스택',
      '- React 19 + TypeScript + Vite',
      '- TanStack Query (서버 상태) / Zustand (클라이언트 상태)',
      '',
      '## 실행',
      '```bash',
      'npm install && npm run dev',
      '```',
    ].join('\n'),
    tech_stacks: ['React', 'TypeScript', 'Vite', 'TanStack Query', 'Zustand'],
  },
  'hello-world-backend': {
    readme: [
      '# Hello World Backend',
      '',
      '개발자 SNS **Hello World**의 API 서버입니다.',
      '',
      '## 기술 스택',
      '- Spring Boot 3 / MyBatis / MySQL',
      '- Redis (좋아요·팔로우 카운트 정본)',
    ].join('\n'),
    tech_stacks: ['Java', 'Spring Boot', 'MyBatis', 'MySQL', 'Redis'],
  },
  'portfolio-site': {
    readme: [
      '# Portfolio',
      '',
      'Next.js로 만든 개인 포트폴리오 사이트. Vercel로 배포합니다.',
      '',
      '## 배포',
      'https://portfolio.example.com',
    ].join('\n'),
    tech_stacks: ['Next.js', 'TypeScript', 'Tailwind CSS'],
  },
  'algo-study': {
    readme: '# Algo Study\n\n자료구조·알고리즘 문제 풀이 저장소입니다.\n\n- 백준 / 프로그래머스\n- 주 2회 스터디',
    tech_stacks: ['Python'],
  },
  'chat-server-poc': {
    readme: '# Chat Server PoC\n\nSTOMP 프로토콜 기반 실시간 채팅 서버 개념 검증.\n\n## 프로토콜\n- CONNECT → SUBSCRIBE → SEND 흐름 검증\n- heart-beat 10s',
    tech_stacks: ['Java', 'Spring Boot', 'WebSocket', 'STOMP'],
  },
}

// ── profile: 프로필 설정 저장·조회 (백엔드 미구현 — msw 목 대상 임시 계약) ──
// GET /api/users/:userId는 이 목이 저장한 프로필만 흉내내고, 그 외(실제 가입된
// 다른 사용자)는 passthrough로 실서버에 그대로 넘긴다 — 안 그러면 팔로우 목록 등에서
// 보이는 진짜 사용자들까지 이 목이 가짜로 답해버린다.
interface MockProfile {
  user_id: number
  nickname: string | null
  introduce: string | null
  profile_image_url: string | null
}

// 프로필·팔로우 관계는 sessionStorage에 백업해뒀다가 모듈 로드 시 복원한다.
// 새로고침(주소창 직접 입력 포함)해도 안 날아가게 하려는 것 — 페이지 이동마다
// 9001~9003처럼 링크가 없는 테스트 유저에게 가려면 주소창 입력이 불가피해서
// 순수 메모리 저장(Map)만으로는 "여러 명 팔로우 → 목록 확인"이 안 됐다.
// 탭을 닫으면(세션 종료) 사라지는 건 유지 — 그때는 다시 처음부터 시작.
function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

const PROFILES_STORAGE_KEY = 'msw:mockProfiles'
const FOLLOW_GRAPH_STORAGE_KEY = 'msw:mockFollowGraph'

const mockProfiles = new Map<number, MockProfile>(
  loadJSON<[number, MockProfile][]>(PROFILES_STORAGE_KEY, []),
)

function saveProfiles() {
  sessionStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify([...mockProfiles.entries()]))
}

// 팔로우 목록 UI(한줄소개·아바타 클릭·빈 상태 등) 확인용 목 전용 유저.
// 실제 가입 계정(권영민 등)과 안 섞이게 9000번대로 분리 — 이 ID로 팔로우하면
// GET /api/users/:userId도 이 목이 답해서(위 mockProfiles), 실서버로 안 새어나간다.
// sessionStorage에 이미 저장된 값이 있으면(직접 수정해봤다면) 그걸 우선한다.
if (!mockProfiles.has(9001)) {
  mockProfiles.set(9001, {
    user_id: 9001,
    nickname: '테스트유저1',
    introduce: '프론트엔드 개발자입니다. 잘 부탁드려요!',
    profile_image_url: null,
  })
}
if (!mockProfiles.has(9002)) {
  mockProfiles.set(9002, {
    user_id: 9002,
    nickname: '테스트유저2',
    introduce: null,
    profile_image_url: null,
  })
}
if (!mockProfiles.has(9003)) {
  mockProfiles.set(9003, {
    user_id: 9003,
    nickname: null, // 닉네임 미설정 계정도 팔로우 목록에 섞일 수 있다 — 그 케이스 재현.
    introduce: null,
    profile_image_url: null,
  })
}
saveProfiles()

/** Authorization 헤더의 JWT에서 sub(=user_id)를 꺼낸다. 실서버가 발급한 진짜 토큰을 읽기만 한다. */
function getViewerId(request: Request): number | null {
  const auth = request.headers.get('Authorization')
  if (!auth?.startsWith('Bearer ')) return null
  try {
    const base64Url = auth.slice('Bearer '.length).split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const { sub } = JSON.parse(atob(padded)) as { sub?: string }
    return sub ? Number(sub) : null
  } catch {
    return null
  }
}

// ── follow: 팔로우/언팔로우·수·목록 (백엔드 미구현 — msw 목 대상 임시 계약) ──
// followerId -> 그가 팔로우하는 사람들의 id 집합. mockProfiles와 같은 이유로 sessionStorage에 백업.
const mockFollowGraph = new Map<number, Set<number>>(
  loadJSON<[number, number[]][]>(FOLLOW_GRAPH_STORAGE_KEY, []).map(
    ([id, list]) => [id, new Set(list)],
  ),
)

function saveFollowGraph() {
  const entries = [...mockFollowGraph.entries()].map(([id, set]) => [id, [...set]])
  sessionStorage.setItem(FOLLOW_GRAPH_STORAGE_KEY, JSON.stringify(entries))
}

function followingSetOf(userId: number): Set<number> {
  let set = mockFollowGraph.get(userId)
  if (!set) {
    set = new Set()
    mockFollowGraph.set(userId, set)
  }
  return set
}

function isFollowingMock(followerId: number, targetId: number): boolean {
  return mockFollowGraph.get(followerId)?.has(targetId) ?? false
}

function followerCountOf(userId: number): number {
  let count = 0
  for (const set of mockFollowGraph.values()) {
    if (set.has(userId)) count += 1
  }
  return count
}

/**
 * id로 유저 정보를 찾는다. 이 목이 아는 계정(mockProfiles)이면 그대로 쓰고,
 * 아니면(권영민 등 실제 가입 계정) GET /api/users/:id를 다시 불러서 진짜 닉네임을
 * 가져온다 — 그 요청도 같은 msw 안에서 처리되므로, 우리가 모르는 id면 위
 * '회원 단건 조회' 핸들러가 알아서 실서버로 passthrough한다.
 * (이전엔 그냥 "유저{id}"로 지어냈는데, 실제 가입 계정을 팔로우하면 엉뚱한
 * 이름으로 보이는 버그가 있었다.)
 */
async function resolveUserSummary(userId: number, authHeader: string | null) {
  const cached = mockProfiles.get(userId)
  if (cached) {
    return {
      user_id: userId,
      nickname: cached.nickname,
      introduce: cached.introduce,
      profile_image_url: cached.profile_image_url,
    }
  }
  try {
    const res = await fetch(`/api/users/${userId}`, {
      headers: authHeader ? { Authorization: authHeader } : undefined,
    })
    if (res.ok) {
      const json = (await res.json()) as { data?: Record<string, unknown> }
      const data = json.data ?? {}
      return {
        user_id: userId,
        nickname: (data.nickname as string | undefined) ?? null,
        introduce: (data.introduce as string | undefined) ?? null,
        profile_image_url: (data.profile_image_url as string | undefined) ?? null,
      }
    }
  } catch {
    // 네트워크 실패 등 — 아래 자리표시자로 대체한다.
  }
  return { user_id: userId, nickname: `유저${userId}`, introduce: null, profile_image_url: null }
}

// ── posts: 프로필 하단 게시글 그리드 (백엔드 미구현 — msw 목 대상 임시 계약) ──
// 명세서에 이 API 문서가 따로 없어서, 팔로우 목록과 같은 형태(content/next_cursor/
// has_next)로 맞췄다. 결정적(deterministic) 목 데이터라 같은 user_id는 새로고침해도
// 항상 같은 개수·내용을 돌려준다 — 별도 저장소 없이도 일관되게 보인다.
const THUMBNAIL_COLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#60a5fa', '#a78bfa']

function placeholderThumbnail(seed: number): string {
  const color = THUMBNAIL_COLORS[seed % THUMBNAIL_COLORS.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="${color}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function mockPostsFor(userId: number) {
  // 유저마다 게시글 개수가 다르게 보이도록 2~6개 사이에서 결정적으로 정한다.
  const count = (userId % 5) + 2
  return Array.from({ length: count }, (_, i) => {
    const postId = userId * 100 + i
    return {
      post_id: postId,
      // 3개 중 1개는 썸네일 없는 케이스(카드뉴스가 아닌 텍스트 위주 글 등)도 재현.
      thumbnail_url: i % 3 === 0 ? null : placeholderThumbnail(postId),
      post_type: i % 2 === 0 ? 'PROJECT' : 'CARD_NEWS',
    }
  })
}

// ── github: 프로필 기술스택·잔디 ──────────────────────────────────
// 실제 명세는 GET /api/github(내 계정 전용, camelCase 응답)뿐이라 다른 사람 프로필에
// 상시 노출하는 용도로는 못 쓴다. 그 공개 조회 엔드포인트가 스펙에 없는 걸 백엔드팀에
// 보고할 때까지, 프론트는 GET /api/users/:userId/github로 임시 대체한다.
// 응답 필드는 실제 스펙(githubLogin/lastSyncedAt/developerType/activitySummary/
// techStacks[].{name,percentage})을 그대로 따르되, contributions(잔디 원본 데이터)는
// 스펙에 없어서 프론트가 지어낸 필드다 — features/profile/types.ts 주석 참고.
// 9003(닉네임 미설정 테스트 유저)은 GitHub 미연동 케이스도 겸해서, 실제 에러 코드와
// 동일하게 404 GITHUB_NOT_CONNECTED로 응답한다.
const GITHUB_NOT_CONNECTED_USER_IDS = new Set([9003])

const TECH_STACK_POOL = [
  'React', 'TypeScript', 'Vue', 'Java', 'Spring Boot',
  'Python', 'Node.js', 'Go', 'MySQL', 'Redis', 'Docker', 'AWS',
]

const DEVELOPER_TYPE_POOL = ['꾸준 성장형', '몰입 스퍼트형', '균형 잡힌 협업형', '새벽형 사이드프로젝트러']

function mockTechStacksFor(userId: number): { name: string; percentage: number }[] {
  const count = (userId % 3) + 2
  const names = Array.from(
    { length: count },
    (_, i) => TECH_STACK_POOL[(userId + i * 3) % TECH_STACK_POOL.length],
  )
  // 비율 합이 100이 되도록 앞에서부터 절반씩 채우고, 마지막 항목이 나머지를 가져간다.
  const percentages: number[] = []
  let remaining = 100
  names.forEach((_, i) => {
    if (i === names.length - 1) {
      percentages.push(remaining)
      return
    }
    const share = Math.round(remaining / 2)
    percentages.push(share)
    remaining -= share
  })
  return names.map((name, i) => ({ name, percentage: percentages[i] }))
}

// Math.random 대신 시드 기반으로 새로고침해도 같은 잔디가 나오게 한다.
function seededCount(seed: number): number {
  const x = Math.sin(seed) * 10000
  return Math.floor((x - Math.floor(x)) * 11) // 0~10
}

function mockContributionsFor(userId: number) {
  const days = 371 // GitHub 잔디와 동일하게 53주 x 7일
  const today = new Date()
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today)
    date.setDate(date.getDate() - (days - 1 - i))
    return { date: date.toISOString().slice(0, 10), count: seededCount(userId * 1000 + i) }
  })
}

export const handlers = [
  http.get('/api/github/repos', async () => {
    await delay(400)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '저장소 목록 조회 성공',
      data: { repos: MOCK_REPOS },
    })
  }),

  http.post('/api/posts/analyze', async ({ request }) => {
    await delay(700)
    const { github_url } = (await request.json()) as { github_url: string }
    // 실패 플로우 확인용 스위치: URL에 'fail'이 들어 있으면 조회 실패를 재현한다.
    if (github_url.includes('fail')) {
      return HttpResponse.json(
        {
          status: 'ERROR',
          code: 'GITHUB_REPO_NOT_FOUND',
          message: 'GitHub 저장소를 찾을 수 없습니다.',
        },
        { status: 404 },
      )
    }
    const repoName = github_url.replace(/\/+$/, '').split('/').pop() ?? ''
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '프로젝트 분석 성공',
      data: ANALYSIS_BY_REPO[repoName] ?? DEFAULT_ANALYSIS,
    })
  }),

  // ── 파일 업로드 (등록 시에만 업로드 — 시퀀스의 Orphan File 방지 흐름) ──

  http.post('/api/files', async ({ request }) => {
    await delay(400)
    const file = (await request.formData()).get('file')
    if (!(file instanceof File)) {
      return HttpResponse.json(
        { status: 'FAIL', code: 'COMMON_INVALID_PARAM', message: '파일이 없습니다.' },
        { status: 400 },
      )
    }
    const fileId = crypto.randomUUID()
    uploadedFiles.set(fileId, file)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '파일 업로드 성공',
      data: { file_url: `/api/files/${fileId}` },
    })
  }),

  // 업로드한 파일을 그대로 돌려줘서 <img src>가 실제로 보이게 한다.
  http.get('/api/files/:fileId', ({ params }) => {
    const file = uploadedFiles.get(params.fileId as string)
    if (!file) return new HttpResponse(null, { status: 404 })
    return new HttpResponse(file, { headers: { 'Content-Type': file.type } })
  }),

  // ── 프로필 설정 저장 ──
  http.post('/api/profiles', async ({ request }) => {
    await delay(400)
    const viewerId = getViewerId(request)
    if (viewerId === null) {
      return HttpResponse.json(
        {
          status: 'ERROR',
          code: 'AUTH_001',
          message: '인증 정보가 유효하지 않거나 만료되었습니다.',
        },
        { status: 401 },
      )
    }
    const body = (await request.json()) as {
      nickname?: string
      introduce?: string
      profile_image_url?: string
    } | null
    // 명세상 부분 갱신 — 안 보낸 필드는 기존 값을 유지한다.
    const existing = mockProfiles.get(viewerId)
    mockProfiles.set(viewerId, {
      user_id: viewerId,
      nickname: body?.nickname ?? existing?.nickname ?? null,
      introduce: body?.introduce ?? existing?.introduce ?? null,
      profile_image_url: body?.profile_image_url ?? existing?.profile_image_url ?? null,
    })
    saveProfiles()
    return HttpResponse.json(
      {
        status: 'SUCCESS',
        message: '프로필이 저장되었습니다.',
        data: { user_id: viewerId },
      },
      { status: 201 },
    )
  }),

  // ── 회원 단건 조회 — 이 목이 만든 프로필만 답하고, 나머지는 실서버로 통과 ──
  http.get('/api/users/:userId', ({ params }) => {
    const userId = Number(params.userId)
    const profile = mockProfiles.get(userId)
    if (!profile) return passthrough()
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청에 성공하였습니다.',
      data: profile,
    })
  }),

  // ── 팔로우/언팔로우 ──
  http.post('/api/users/:userId/follow', ({ request, params }) => {
    const viewerId = getViewerId(request)
    const targetId = Number(params.userId)
    if (viewerId === null) {
      return HttpResponse.json(
        { status: 'ERROR', code: 'AUTH_001', message: '인증 정보가 유효하지 않거나 만료되었습니다.' },
        { status: 401 },
      )
    }
    if (viewerId === targetId) {
      return HttpResponse.json(
        { status: 'ERROR', code: 'CANNOT_FOLLOW_SELF', message: '자기 자신은 팔로우할 수 없습니다.' },
        { status: 400 },
      )
    }
    followingSetOf(viewerId).add(targetId)
    saveFollowGraph()
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { is_following: true, follower_count: followerCountOf(targetId) },
    })
  }),

  http.delete('/api/users/:userId/follow', ({ request, params }) => {
    const viewerId = getViewerId(request)
    const targetId = Number(params.userId)
    if (viewerId === null) {
      return HttpResponse.json(
        { status: 'ERROR', code: 'AUTH_001', message: '인증 정보가 유효하지 않거나 만료되었습니다.' },
        { status: 401 },
      )
    }
    followingSetOf(viewerId).delete(targetId)
    saveFollowGraph()
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { is_following: false, follower_count: followerCountOf(targetId) },
    })
  }),

  // 팔로우 상태 단건 조회 — ProfilePage의 FollowButton 초기 상태용.
  http.get('/api/users/:userId/follow', ({ request, params }) => {
    const viewerId = getViewerId(request) ?? -1
    const targetId = Number(params.userId)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청에 성공하였습니다.',
      data: {
        is_following: isFollowingMock(viewerId, targetId),
        follower_count: followerCountOf(targetId),
      },
    })
  }),

  http.get('/api/users/:userId/followers/count', ({ params }) => {
    const userId = Number(params.userId)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { follower_count: followerCountOf(userId) },
    })
  }),

  http.get('/api/users/:userId/following/count', ({ params }) => {
    const userId = Number(params.userId)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { following_count: followingSetOf(userId).size },
    })
  }),

  // 페이징(cursor)은 재현하지 않는다 — 이 목의 목적은 목록 UI(한줄소개·아바타
  // 링크·빈 상태) 확인이지 무한 스크롤 자체는 이미 실서버 명세 기준으로 검증됨.
  http.get('/api/users/:userId/following', async ({ request, params }) => {
    const userId = Number(params.userId)
    const viewerId = getViewerId(request) ?? -1
    const authHeader = request.headers.get('Authorization')
    const ids = [...followingSetOf(userId)]
    const content = await Promise.all(
      ids.map(async (id) => ({
        ...(await resolveUserSummary(id, authHeader)),
        is_following: isFollowingMock(viewerId, id),
      })),
    )
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { content, next_cursor: null, has_next: false },
    })
  }),

  http.get('/api/users/:userId/followers', async ({ request, params }) => {
    const userId = Number(params.userId)
    const viewerId = getViewerId(request) ?? -1
    const authHeader = request.headers.get('Authorization')
    const followerIds = [...mockFollowGraph.entries()]
      .filter(([, following]) => following.has(userId))
      .map(([followerId]) => followerId)
    const content = await Promise.all(
      followerIds.map(async (id) => ({
        ...(await resolveUserSummary(id, authHeader)),
        is_following: isFollowingMock(viewerId, id),
      })),
    )
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { content, next_cursor: null, has_next: false },
    })
  }),

  // ── 프로필 하단 게시글 그리드 ──
  http.get('/api/users/:userId/posts', ({ params }) => {
    const userId = Number(params.userId)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: { content: mockPostsFor(userId), next_cursor: null, has_next: false },
    })
  }),

  // ── 프로필 기술스택·잔디 ──
  http.get('/api/users/:userId/github', ({ params }) => {
    const userId = Number(params.userId)
    if (GITHUB_NOT_CONNECTED_USER_IDS.has(userId)) {
      return HttpResponse.json(
        {
          status: 'ERROR',
          code: 'GITHUB_NOT_CONNECTED',
          message: 'GitHub 계정이 연동되지 않았습니다.',
        },
        { status: 404 },
      )
    }
    const now = new Date()
    now.setHours(3, 0, 0, 0) // 실제 동기화 배치 시각(매일 새벽 3시)을 흉내낸다.
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '요청이 처리되었습니다.',
      data: {
        githubLogin: `mock-gh-${userId}`,
        lastSyncedAt: now.toISOString().slice(0, 19),
        developerType: DEVELOPER_TYPE_POOL[userId % DEVELOPER_TYPE_POOL.length],
        activitySummary: '최근 3개월 동안 꾸준한 커밋과 프로젝트 활동을 유지하고 있습니다.',
        techStacks: mockTechStacksFor(userId),
        contributions: mockContributionsFor(userId),
      },
    })
  }),

  // ── 게시물 생성 ──
  // 목 모드에서는 생성까지 목으로 막는다 — 목 업로드 URL은 이 브라우저 메모리에만
  // 존재하므로, 실 DB로 게시하면 영구히 깨진 이미지 URL이 쌓이기 때문.
  // 단, 실서버가 하는 검증은 그대로 재현한다 — "목에선 되는데 붙이면 깨지는" 요청 방지.
  http.post('/api/posts', async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as Partial<PostCreateRequest> | null
    // 실서버 검증과 동일: post_type·content 필수 (features/feed/types.ts 참고).
    if (
      !body ||
      (body.post_type !== 'PROJECT' && body.post_type !== 'CARD_NEWS') ||
      typeof body.content !== 'string' ||
      body.content.trim().length === 0
    ) {
      return HttpResponse.json(
        {
          status: 'FAIL',
          code: 'COMMON_INVALID_PARAM',
          message: '잘못된 요청입니다.',
        },
        { status: 400 },
      )
    }
    // 중복 태그는 실서버에서 uk_post_tags UNIQUE 위반 → 500. 같은 증상을 재현한다.
    const tags = body.tech_stacks ?? []
    if (new Set(tags).size !== tags.length) {
      return HttpResponse.json(
        {
          status: 'ERROR',
          code: 'COMMON_SERVER_ERROR',
          message: '서버 내부 오류가 발생했습니다.',
        },
        { status: 500 },
      )
    }
    nextPostId += 1
    return HttpResponse.json(
      {
        status: 'SUCCESS',
        message: '게시물이 등록되었습니다.',
        data: { post_id: nextPostId },
      },
      { status: 201 },
    )
  }),
]
