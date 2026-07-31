import { apiClient } from './client'
import type { ApiResponse, UploadFileResponse } from './types'

/**
 * 파일 1개 업로드 → 접근 URL 반환.
 * 백엔드 미구현 — msw 목(src/mocks/handlers.ts) 대상 임시 계약. feed(게시물)·profile
 * (프로필 이미지) 둘 이상이 쓰게 되어 api/(공유 인프라)로 승격했다.
 * "게시/저장 확정 시점에만" 호출하는 패턴을 호출하는 쪽에서 지킨다 (Orphan File 방지).
 */
export async function uploadFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await apiClient.post<ApiResponse<UploadFileResponse>>(
    '/api/files',
    formData,
  )
  return data.data.file_url
}
