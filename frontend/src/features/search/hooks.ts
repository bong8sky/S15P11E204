import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  deleteAllSearchHistory,
  deleteSearchHistory,
  getRecentSearches,
  saveSearchHistory,
  searchAll,
  searchByType,
} from './api'
import { GROUP_KEY_BY_TYPE } from './types'
import type { SearchTabType } from './types'

/**
 * 통합 검색 (type=ALL). keyword는 실행이 확정된 검색어(URL 기준)를 받는다 —
 * 실행 시점(버튼/Enter) 판단은 화면(SearchView) 책임이고, 여기는 2자 미만이면
 * 아예 요청하지 않는 것만 보장한다
 * (명세: 공백 trim 후 2자 이상, 미달 시 서버가 400 KEYWORD_TOO_SHORT).
 */
export function useSearchAll(keyword: string) {
  return useQuery({
    queryKey: ['search', 'ALL', keyword],
    queryFn: () => searchAll(keyword),
    enabled: keyword.length >= 2,
  })
}

/** 카테고리 탭 검색 — 커서 무한 스크롤. */
export function useSearchTab(keyword: string, type: SearchTabType) {
  return useInfiniteQuery({
    queryKey: ['search', type, keyword],
    queryFn: ({ pageParam }) => searchByType(keyword, type, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      const group = lastPage.results[GROUP_KEY_BY_TYPE[type]]
      return group?.has_next ? (group.next_cursor ?? undefined) : undefined
    },
    enabled: keyword.length >= 2,
  })
}

/** 최근 검색어 — 검색어가 비어 있을 때만 화면에 보이므로 enabled로 호출 시점을 제어한다. */
export function useRecentSearches(enabled = true) {
  return useQuery({
    queryKey: ['search', 'recent'],
    queryFn: getRecentSearches,
    enabled,
  })
}

/**
 * 결과 클릭 → 검색어를 기록 최상단으로 (명세: 검색 기록 저장/갱신).
 * 페이지 이동 직전에 fire-and-forget으로 부른다. 실패해도 사용자 흐름을 막지 않고,
 * 최근 검색어 캐시만 무효화해 다음에 검색창을 열 때 갱신된 순서가 보이게 한다.
 */
export function useSaveSearchHistory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: saveSearchHistory,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['search', 'recent'] })
    },
  })
}

/** 검색 기록 삭제 — historyId를 주면 개별, 안 주면 전체. */
export function useDeleteSearchHistory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (historyId?: number) =>
      historyId === undefined
        ? deleteAllSearchHistory()
        : deleteSearchHistory(historyId),
    // 실패해도 서버 상태를 다시 받아 화면과 어긋나지 않게 — onSuccess가 아니라 onSettled.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['search', 'recent'] })
    },
  })
}
