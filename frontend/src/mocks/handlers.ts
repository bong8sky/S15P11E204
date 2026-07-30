import { delay, http, HttpResponse } from 'msw'
import type {
  PostAuthor,
  PostComment,
  PostCreateRequest,
  PostSummary,
} from '@/features/feed/types'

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

// ── 피드 시드 데이터 ─────────────────────────────
// 이미지는 외부 placeholder(picsum)를 쓴다 — 목 전용 데이터라 앱 코드와 무관하고,
// 오프라인에서는 이미지만 안 뜰 뿐 피드는 동작한다.

const MOCK_USERS = [
  { user_id: 101, nickname: '김싸피', profile_image_url: 'https://picsum.photos/seed/u101/80' },
  { user_id: 102, nickname: 'devHana', profile_image_url: null },
  { user_id: 103, nickname: '백엔드꿈나무', profile_image_url: 'https://picsum.photos/seed/u103/80' },
  { user_id: 104, nickname: 'jun.dev', profile_image_url: null },
]

/** 목 모드에서 글을 쓰면 이 계정으로 저장된다 — 실제 로그인 사용자 정보는 목이 알 수 없다. */
const MOCK_ME = { user_id: 999, nickname: '나', profile_image_url: null }

const SEED_POSTS: PostSummary[] = [
  {
    post_id: 26,
    post_type: 'PROJECT',
    author: MOCK_USERS[0],
    content:
      '# Hello World\n\n개발자 SNS를 만들고 있습니다. 피드·채팅·알림까지 실시간으로 붙일 예정이에요. React 19 + Spring Boot 3 조합입니다.',
    thumbnail_url: 'https://picsum.photos/seed/post26/600/338',
    image_urls: [],
    tech_stacks: ['React', 'TypeScript', 'Spring Boot', 'MySQL', 'Redis'],
    like_count: 24,
    comment_count: 6,
    is_liked: true,
    created_at: '2026-07-29T09:30:00Z',
  },
  {
    post_id: 25,
    post_type: 'CARD_NEWS',
    author: MOCK_USERS[1],
    content:
      'HTTP 상태 코드, 이것만 알면 됩니다. 401과 403의 차이, 301과 302의 차이를 카드 3장으로 정리했어요.',
    thumbnail_url: null,
    image_urls: [
      'https://picsum.photos/seed/post25a/600/600',
      'https://picsum.photos/seed/post25b/600/600',
      'https://picsum.photos/seed/post25c/600/600',
    ],
    tech_stacks: ['HTTP', '네트워크'],
    like_count: 41,
    comment_count: 9,
    is_liked: false,
    created_at: '2026-07-28T21:10:00Z',
  },
  {
    post_id: 24,
    post_type: 'PROJECT',
    author: MOCK_USERS[2],
    content:
      '# Chat Server PoC\n\nSTOMP 기반 실시간 채팅 서버 개념 검증을 끝냈습니다. CONNECT → SUBSCRIBE → SEND 흐름과 heart-beat 처리까지 확인했어요.',
    thumbnail_url: null,
    image_urls: [],
    tech_stacks: ['Java', 'Spring Boot', 'WebSocket', 'STOMP'],
    like_count: 13,
    comment_count: 3,
    is_liked: false,
    created_at: '2026-07-28T08:45:00Z',
  },
  {
    post_id: 23,
    post_type: 'CARD_NEWS',
    author: MOCK_USERS[3],
    content: 'TanStack Query v5에서 달라진 점을 정리했습니다. onSuccess 콜백 제거가 핵심이에요.',
    thumbnail_url: null,
    image_urls: [
      'https://picsum.photos/seed/post23a/600/600',
      'https://picsum.photos/seed/post23b/600/600',
    ],
    tech_stacks: ['React', 'TanStack Query'],
    like_count: 18,
    comment_count: 5,
    is_liked: false,
    created_at: '2026-07-27T19:20:00Z',
  },
  {
    post_id: 22,
    post_type: 'PROJECT',
    author: MOCK_USERS[1],
    content:
      '# Portfolio\n\nNext.js로 포트폴리오 사이트를 새로 만들었습니다. Vercel 배포까지 완료. 라이브 데모 링크 달아뒀어요.',
    thumbnail_url: 'https://picsum.photos/seed/post22/600/338',
    image_urls: [],
    tech_stacks: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    like_count: 32,
    comment_count: 7,
    is_liked: true,
    created_at: '2026-07-26T14:00:00Z',
  },
  {
    post_id: 21,
    post_type: 'PROJECT',
    author: MOCK_USERS[0],
    content:
      '알고리즘 스터디 저장소를 공개합니다. 백준·프로그래머스 풀이를 주 2회 올리고 있어요. 같이 하실 분 댓글 주세요!',
    thumbnail_url: null,
    image_urls: [],
    tech_stacks: ['Python'],
    like_count: 9,
    comment_count: 11,
    is_liked: false,
    created_at: '2026-07-25T22:30:00Z',
  },
]

const FILLER_TEMPLATES: Pick<PostSummary, 'post_type' | 'content' | 'tech_stacks'>[] = [
  {
    post_type: 'PROJECT',
    content: '사이드 프로젝트 진행 중입니다. 리팩터링하면서 배운 점을 정리해 올릴 예정이에요.',
    tech_stacks: ['React', 'TypeScript'],
  },
  {
    post_type: 'CARD_NEWS',
    content: '자주 쓰는 git 명령어를 카드로 정리했습니다. rebase와 merge의 차이도 다뤄요.',
    tech_stacks: ['Git'],
  },
  {
    post_type: 'PROJECT',
    content: 'Spring Boot로 만든 토이 프로젝트입니다. 계층형 아키텍처 연습용. 피드백 환영합니다!',
    tech_stacks: ['Java', 'Spring Boot'],
  },
]

/** 무한 스크롤 확인용 필러 — 결정적으로 생성한다 (항상 같은 목록). post_id 1~18. */
const FILLER_POSTS: PostSummary[] = Array.from({ length: 18 }, (_, index) => {
  const id = index + 1
  const template = FILLER_TEMPLATES[id % FILLER_TEMPLATES.length]
  return {
    ...template,
    post_id: id,
    author: MOCK_USERS[id % MOCK_USERS.length],
    thumbnail_url:
      template.post_type === 'PROJECT' && id % 2 === 0
        ? `https://picsum.photos/seed/post${id}/600/338`
        : null,
    image_urls:
      template.post_type === 'CARD_NEWS'
        ? [
            `https://picsum.photos/seed/post${id}a/600/600`,
            `https://picsum.photos/seed/post${id}b/600/600`,
          ]
        : [],
    like_count: (id * 7) % 40,
    comment_count: (id * 3) % 12,
    is_liked: id % 5 === 0,
    created_at: `2026-07-${String(id).padStart(2, '0')}T12:00:00Z`,
  }
})

/** 피드 목 저장소 — 게시물 생성 목이 여기에 추가해서, 방금 게시한 글이 피드 최상단에 보인다. */
const mockPosts: PostSummary[] = [...SEED_POSTS, ...FILLER_POSTS]

// ── 좋아요·댓글 시드 생성기 — post_id 기반 결정적 생성 (새로고침해도 같은 목록) ──

const LIKER_NICKNAMES = [
  '코딩하는곰',
  '새벽커밋러',
  '타입좋아',
  '리액트덕후',
  '머지컨플릭트',
  '논블로킹',
  '캐시미스',
  '오프바이원',
]

/** post_id·순번으로 좋아요 누른 가짜 사용자를 만든다. user_id는 시드 사용자와 안 겹치는 대역. */
function likerOf(postId: number, index: number): PostAuthor {
  const base = LIKER_NICKNAMES[(postId + index) % LIKER_NICKNAMES.length]
  return {
    user_id: 10_000 + postId * 100 + index,
    // 목록이 닉네임 풀보다 길면 순번을 붙여 중복을 피한다.
    nickname: index >= LIKER_NICKNAMES.length ? `${base}${index}` : base,
    profile_image_url:
      (postId + index) % 3 === 0
        ? `https://picsum.photos/seed/liker${postId}-${index}/80`
        : null,
  }
}

const COMMENT_TEMPLATES = [
  '우와 대단해요! 저도 해보고 싶네요.',
  '기술 스택 선정 이유가 궁금합니다.',
  '배포 링크 들어가봤는데 잘 되네요 👍',
  '저장소 구경하고 갑니다. 스타 눌렀어요.',
  'README 정리가 깔끔하네요.',
  '다음 편도 기대할게요!',
]

/** comment_count만큼 결정적으로 생성해 캐시한다 — 페이지네이션이 요청 간에 흔들리지 않게. */
const commentsCache = new Map<number, PostComment[]>()

function commentsOf(post: PostSummary): PostComment[] {
  const cached = commentsCache.get(post.post_id)
  if (cached) return cached
  const baseTime = new Date(post.created_at).getTime()
  const comments = Array.from({ length: post.comment_count }, (_, index) => ({
    // 게시물별 대역을 나눠 comment_id가 겹치지 않게 한다.
    comment_id: post.post_id * 1000 + index + 1,
    author: MOCK_USERS[(post.post_id + index) % MOCK_USERS.length],
    content: COMMENT_TEMPLATES[(post.post_id + index) % COMMENT_TEMPLATES.length],
    // 게시 시각 이후 1시간 간격 — 순번이 클수록(=comment_id가 클수록) 최신.
    created_at: new Date(baseTime + (index + 1) * 3_600_000).toISOString(),
  }))
  commentsCache.set(post.post_id, comments)
  return comments
}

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

export const handlers = [
  // ── 피드 목록 — post_id 내림차순, cursor(마지막 post_id)보다 작은 것부터 size개 ──
  http.get('/api/posts', async ({ request }) => {
    await delay(400)
    const url = new URL(request.url)
    const cursor = Number(url.searchParams.get('cursor')) || null
    const sizeParam = Number(url.searchParams.get('size'))
    const size = sizeParam > 0 ? Math.min(sizeParam, 50) : 10
    const postType = url.searchParams.get('post_type')

    const filtered = [...mockPosts]
      .sort((a, b) => b.post_id - a.post_id)
      .filter((post) => !postType || post.post_type === postType)
      .filter((post) => cursor === null || post.post_id < cursor)

    const posts = filtered.slice(0, size)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '피드 조회 성공',
      data: {
        posts,
        next_cursor: posts.length > 0 ? posts[posts.length - 1].post_id : null,
        has_next: filtered.length > size,
      },
    })
  }),

  // ── 좋아요 토글 — 목 상태를 실제로 뒤집는다 (낙관적 업데이트의 서버 확정값 역할) ──
  http.post('/api/posts/:postId/like', async ({ params }) => {
    await delay(250)
    const post = mockPosts.find((p) => p.post_id === Number(params.postId))
    if (!post) {
      return HttpResponse.json(
        { status: 'ERROR', code: 'POST_NOT_FOUND', message: '게시물을 찾을 수 없습니다.' },
        { status: 404 },
      )
    }
    post.is_liked = !post.is_liked
    post.like_count += post.is_liked ? 1 : -1
    return HttpResponse.json({
      status: 'SUCCESS',
      message: post.is_liked ? '좋아요를 눌렀습니다.' : '좋아요를 취소했습니다.',
      data: { is_liked: post.is_liked, like_count: post.like_count },
    })
  }),

  // ── 좋아요 사용자 목록 — 오프셋 커서 (cursor = 지금까지 받은 개수) ──
  http.get('/api/posts/:postId/likes', async ({ params, request }) => {
    await delay(300)
    const post = mockPosts.find((p) => p.post_id === Number(params.postId))
    if (!post) {
      return HttpResponse.json(
        { status: 'ERROR', code: 'POST_NOT_FOUND', message: '게시물을 찾을 수 없습니다.' },
        { status: 404 },
      )
    }
    const url = new URL(request.url)
    const offset = Number(url.searchParams.get('cursor')) || 0
    const sizeParam = Number(url.searchParams.get('size'))
    const size = sizeParam > 0 ? Math.min(sizeParam, 50) : 20
    // 내가 눌렀으면 맨 앞에 나, 나머지는 결정적 가짜 사용자로 like_count를 채운다.
    const othersCount = Math.max(post.like_count - (post.is_liked ? 1 : 0), 0)
    const allUsers = [
      ...(post.is_liked ? [MOCK_ME] : []),
      ...Array.from({ length: othersCount }, (_, i) => likerOf(post.post_id, i)),
    ]
    const users = allUsers.slice(offset, offset + size)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '좋아요 목록 조회 성공',
      data: {
        users,
        next_cursor: offset + users.length,
        has_next: offset + users.length < allUsers.length,
      },
    })
  }),

  // ── 댓글 목록 — comment_id 내림차순(최신순), 피드와 같은 id 커서 ──
  http.get('/api/posts/:postId/comments', async ({ params, request }) => {
    await delay(300)
    const post = mockPosts.find((p) => p.post_id === Number(params.postId))
    if (!post) {
      return HttpResponse.json(
        { status: 'ERROR', code: 'POST_NOT_FOUND', message: '게시물을 찾을 수 없습니다.' },
        { status: 404 },
      )
    }
    const url = new URL(request.url)
    const cursor = Number(url.searchParams.get('cursor')) || null
    const sizeParam = Number(url.searchParams.get('size'))
    const size = sizeParam > 0 ? Math.min(sizeParam, 50) : 5
    const filtered = [...commentsOf(post)]
      .sort((a, b) => b.comment_id - a.comment_id)
      .filter((comment) => cursor === null || comment.comment_id < cursor)
    const comments = filtered.slice(0, size)
    return HttpResponse.json({
      status: 'SUCCESS',
      message: '댓글 조회 성공',
      data: {
        comments,
        next_cursor:
          comments.length > 0 ? comments[comments.length - 1].comment_id : null,
        has_next: filtered.length > size,
      },
    })
  }),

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
    // 피드 목 저장소에도 넣는다 — 방금 게시한 글이 피드 최상단에 보이게.
    mockPosts.unshift({
      post_id: nextPostId,
      post_type: body.post_type,
      author: MOCK_ME,
      content: body.content,
      thumbnail_url: body.thumbnail_url ?? null,
      image_urls: body.image_urls ?? [],
      tech_stacks: tags,
      like_count: 0,
      comment_count: 0,
      is_liked: false,
      created_at: new Date().toISOString(),
    })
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
