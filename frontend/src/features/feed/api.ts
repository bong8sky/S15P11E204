import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  AnalyzeProjectRequest,
  AnalyzeProjectResponse,
  FeedResponse,
  GithubReposResponse,
  PostCommentsResponse,
  PostCreateRequest,
  PostCreateResponse,
  PostLikesResponse,
  PostType,
  ToggleLikeResponse,
  UploadFileResponse,
} from './types'

/**
 * 게시물 생성. 인증 필수 엔드포인트라 skipAuthRefresh를 붙이지 않는다 —
 * 여기서 오는 401은 진짜 토큰 만료이므로 인터셉터의 자동 재발급이 정상 동작해야 한다.
 */
export async function createPost(request: PostCreateRequest) {
  const { data } = await apiClient.post<ApiResponse<PostCreateResponse>>(
    '/api/posts',
    request,
  )
  return data.data
}

// ── 아래는 백엔드 미구현 — msw 목(src/mocks/handlers.ts) 대상 임시 계약 ──

/** 피드 목록 — post_id 내림차순 커서 페이지네이션. post_type을 주면 해당 타입만. */
export async function getPosts(params: {
  cursor?: number
  size: number
  post_type?: PostType
}) {
  const { data } = await apiClient.get<ApiResponse<FeedResponse>>('/api/posts', {
    params,
  })
  return data.data
}

/** 연동된 GitHub 계정의 저장소 목록. */
export async function getGithubRepos() {
  const { data } =
    await apiClient.get<ApiResponse<GithubReposResponse>>('/api/github/repos')
  return data.data.repos
}

/** GitHub 저장소 분석 → 요약 + 기술 스택 (시퀀스 다이어그램의 AI 분석 흐름). */
export async function analyzeProject(request: AnalyzeProjectRequest) {
  const { data } = await apiClient.post<ApiResponse<AnalyzeProjectResponse>>(
    '/api/posts/analyze',
    request,
  )
  return data.data
}

/** 좋아요 토글 — 서버가 토글 후 최종 상태를 돌려준다 (누름/해제 판단은 서버 몫). */
export async function toggleLike(postId: number) {
  const { data } = await apiClient.post<ApiResponse<ToggleLikeResponse>>(
    `/api/posts/${postId}/like`,
  )
  return data.data
}

/** 좋아요 누른 사용자 목록 — 커서 페이지네이션. */
export async function getPostLikes(
  postId: number,
  params: { cursor?: number; size: number },
) {
  const { data } = await apiClient.get<ApiResponse<PostLikesResponse>>(
    `/api/posts/${postId}/likes`,
    { params },
  )
  return data.data
}

/** 댓글 목록 — comment_id 내림차순(최신순) 커서 페이지네이션. */
export async function getPostComments(
  postId: number,
  params: { cursor?: number; size: number },
) {
  const { data } = await apiClient.get<ApiResponse<PostCommentsResponse>>(
    `/api/posts/${postId}/comments`,
    { params },
  )
  return data.data
}

/** 파일 1개 업로드 → 접근 URL 반환. 게시 확정 시에만 호출한다 (Orphan File 방지). */
export async function uploadFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<ApiResponse<UploadFileResponse>>(
    '/api/files',
    formData,
  )
  return data.data.file_url
}
