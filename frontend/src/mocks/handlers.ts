import { delay, http, HttpResponse } from 'msw'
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
