import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  AnalyzeProjectRequest,
  AnalyzeProjectResponse,
  GithubReposResponse,
  PostCreateRequest,
  PostCreateResponse,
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

// ── 아래 3개는 백엔드 미구현 — msw 목(src/mocks/handlers.ts) 대상 임시 계약 ──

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
