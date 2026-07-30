/** 서버 posts.post_type 값. */
export type PostType = 'PROJECT' | 'CARD_NEWS'

/**
 * POST /api/posts 요청 바디.
 *
 * 서버 검증은 post_type·content 필수 확인뿐이고 타입별 필드 구분도 하지 않는다.
 * PROJECT/CARD_NEWS에 맞는 필드만 담아 보내는 책임은 프론트에 있다.
 */
export interface PostCreateRequest {
  post_type: PostType
  /** Markdown 본문. */
  content: string
  thumbnail_url?: string
  github_url?: string
  /** 서버에서는 posts.project_link 컬럼에 저장된다 — iframe 라이브 데모용. */
  deploy_url?: string
  /** AI 또는 사용자가 작성한 프로젝트 요약. 서버에서는 posts.ai_summary에 저장된다. */
  summary?: string
  /** 중복 값을 보내면 서버 uk_post_tags UNIQUE 제약으로 500이 난다 — 보내기 전에 제거해야 한다. */
  tech_stacks?: string[]
  /** 카드뉴스 이미지. 배열 순서가 그대로 display_order(0부터)로 저장된다. */
  image_urls?: string[]
}

export interface PostCreateResponse {
  post_id: number
}

/**
 * ── 아래는 임시 계약 (백엔드 미구현, src/mocks/handlers.ts 목 기준) ──
 * 저장소 목록·프로젝트 분석·파일 업로드 API는 백엔드에 아직 없다.
 * 실제 구현될 때 URL·필드를 팀과 합의해 목 핸들러와 여기를 함께 고친다.
 */

export interface GithubRepo {
  repo_id: number
  name: string
  full_name: string
  html_url: string
  description: string | null
  language: string | null
  updated_at: string
}

export interface GithubReposResponse {
  repos: GithubRepo[]
}

export interface AnalyzeProjectRequest {
  github_url: string
}

/** 저장소 분석 응답 — README 본문과 기술 스택을 돌려준다. README는 작성 폼의 본문에 채운다. */
export interface AnalyzeProjectResponse {
  readme: string
  tech_stacks: string[]
}

// UploadFileResponse는 feed 전용이 아니게 되어 @/api/types로 옮겼다 (profile도 씀).
