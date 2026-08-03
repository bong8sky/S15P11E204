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

// ── 피드 목록 (GET /api/posts) — 백엔드 미구현, 위와 같은 임시 계약 ──

export interface PostAuthor {
  user_id: number
  nickname: string
  profile_image_url: string | null
}

/** 피드 카드 1장. content는 Markdown 원문이라 카드에서는 발췌해 보여준다. */
export interface PostSummary {
  post_id: number
  post_type: PostType
  author: PostAuthor
  content: string
  thumbnail_url: string | null
  /** CARD_NEWS 이미지 — display_order 순. PROJECT는 빈 배열. */
  image_urls: string[]
  tech_stacks: string[]
  like_count: number
  comment_count: number
  is_liked: boolean
  created_at: string
}

/** 커서 페이지네이션 — next_cursor는 마지막 post_id. has_next가 false면 끝. */
export interface FeedResponse {
  posts: PostSummary[]
  next_cursor: number | null
  has_next: boolean
}

// ── 게시글 상세 (백엔드 미구현, 위와 같은 임시 계약) ──

/**
 * GET /api/posts/{post_id} — 상세는 피드 카드 필드에 링크·요약이 더 붙는다.
 * content는 Markdown 전문 그대로 렌더한다 (피드는 발췌, 상세는 전문).
 */
export interface PostDetailResponse extends PostSummary {
  github_url: string | null
  /** 서버 posts.project_link — 좌측 체험 영역 iframe에 넣는 배포 URL. 깃허브 주소가 아니라 아무 배포 사이트나 된다. */
  deploy_url: string | null
  /** 서버 posts.ai_summary. null이면 아직 생성 전 — AI 요약 버튼이 생성 API를 부른다. */
  ai_summary: string | null
}

/** POST /api/posts/{post_id}/ai-summary — 요약을 생성해 저장하고 돌려준다. */
export interface AiSummaryResponse {
  summary: string
}

// ── 좋아요·댓글 (백엔드 미구현, 위와 같은 임시 계약) ──

/** POST /api/posts/{post_id}/like — 토글 후 서버 기준 최종 상태를 돌려준다. */
export interface ToggleLikeResponse {
  is_liked: boolean
  like_count: number
}

/** GET /api/posts/{post_id}/likes — 좋아요 누른 사용자 목록. */
export interface PostLikesResponse {
  users: PostAuthor[]
  next_cursor: number | null
  has_next: boolean
}

// ── 내가 좋아요한 게시물 (GET /api/users/{user_id}/liked-posts) ──
// 위의 임시 계약들과 달리 **백엔드 구현이 이미 있다** (UserLikedPostController, 2026-08-03
// develop 머지). 아래 타입은 그 실물(LikedPostResponse + CursorResponse)을 그대로 옮긴 것.

/**
 * 좋아요한 게시물 1개 — post_likes 기준으로 posts·users를 JOIN한 결과.
 * 피드(PostSummary)와 달리 작성자가 중첩 객체(author)가 아니라 평평한 필드로 온다.
 */
export interface LikedPostItem {
  /** 커서로 쓰는 값 (post_likes.like_id). 목록은 이 값 내림차순 = 좋아요 누른 최신순. */
  like_id: number
  post_id: number
  post_type: PostType
  content: string
  /** 카드뉴스는 첫 이미지가 대표컷으로 들어온다 (서버 JOIN 기준). */
  thumbnail_url: string | null
  like_count: number
  comment_count: number
  author_id: number
  author_nickname: string
  author_profile_image_url: string | null
  /** 내가 좋아요를 누른 시각 (post_likes.created_at). */
  liked_at: string
  post_created_at: string
}

/** 백엔드 공통 CursorResponse<T> 포맷 — 피드의 FeedResponse(posts)와 달리 items 키다. */
export interface LikedPostsResponse {
  items: LikedPostItem[]
  next_cursor: number | null
  has_next: boolean
}

export interface PostComment {
  comment_id: number
  author: PostAuthor
  content: string
  created_at: string
}

/** GET /api/posts/{post_id}/comments — 최신순(comment_id 내림차순). */
export interface PostCommentsResponse {
  comments: PostComment[]
  next_cursor: number | null
  has_next: boolean
}

/** POST /api/posts/{post_id}/comments — 응답 data는 생성된 PostComment (낙관적 임시 항목을 서버 값으로 교체용). */
export interface CommentCreateRequest {
  content: string
}
