import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  RecentSearch,
  RecentSearchesResponse,
  SaveSearchHistoryRequest,
  SearchAllResponse,
  SearchTabResponse,
  SearchTabType,
} from './types'

/** 통합 검색 (type=ALL) — 카테고리별 상위 3건 그룹. */
export async function searchAll(keyword: string) {
  const { data } = await apiClient.get<ApiResponse<SearchAllResponse>>(
    '/api/search',
    { params: { keyword } },
  )
  return data.data
}

/** 카테고리 탭 검색 — 커서 페이징 (limit은 명세 기본값 20). */
export async function searchByType(
  keyword: string,
  type: SearchTabType,
  cursor?: string,
) {
  const { data } = await apiClient.get<ApiResponse<SearchTabResponse>>(
    '/api/search',
    { params: { keyword, type, cursor, limit: 20 } },
  )
  return data.data
}

export async function getRecentSearches(): Promise<RecentSearch[]> {
  const { data } = await apiClient.get<ApiResponse<RecentSearchesResponse>>(
    '/api/search/recent',
    { params: { limit: 10 } },
  )
  return data.data.recent
}

/** 결과 클릭 신호 — 검색어를 기록 최상단으로. 실패해도 화면 흐름에는 영향 없는 부가 기능. */
export async function saveSearchHistory(request: SaveSearchHistoryRequest) {
  await apiClient.post('/api/search/history', request)
}

export async function deleteSearchHistory(historyId: number) {
  await apiClient.delete(`/api/search/history/${historyId}`)
}

export async function deleteAllSearchHistory() {
  await apiClient.delete('/api/search/history')
}
