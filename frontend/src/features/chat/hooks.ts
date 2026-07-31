import { useEffect, useRef } from 'react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { createChatRoom, getChatMessages, getChatRooms, searchChatUsers } from './api'

/** keyword가 빈 문자열이면 호출 자체를 안 한다 — 모달을 막 열었을 때 빈 검색을 안 쏘려는 것. */
export function useChatUserSearch(keyword: string) {
  return useQuery({
    queryKey: ['chat', 'users', 'search', keyword],
    queryFn: () => searchChatUsers(keyword),
    enabled: keyword.trim().length > 0,
  })
}

export function useCreateChatRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createChatRoom,
    // 새 방이든 재사용한 기존 방이든, 목록 화면으로 돌아갔을 때 staleTime(30초) 안에
    // 캐시된 예전 목록이 그대로 보이지 않게 무효화해서 다음 조회 때 다시 받아오게 한다.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] })
    },
  })
}

/** 대화 목록 — 페이지네이션 없이 진입 시 한 번에 전부 받는다 (types.ts 주석 참고). */
export function useChatRooms() {
  return useQuery({
    queryKey: ['chat', 'rooms'],
    queryFn: getChatRooms,
  })
}

/**
 * 방 메시지. 초기 로드(파라미터 없음)로 최신 20개를 받고, 위로 스크롤하면
 * getPreviousPageParam으로 계산한 before 커서로 과거 방향을 이어서 받는다
 * (TanStack Query의 양방향 무한 쿼리 — fetchPreviousPage로 앞쪽에 붙는다).
 *
 * 이 조회 자체가 "읽음 처리" 부수효과를 가진다는 명세라, 첫 페이지를 성공적으로
 * 받으면 대화 목록 캐시를 무효화해서 목록으로 돌아갔을 때 안읽음 뱃지가 사라지게 한다.
 */
export function useChatMessages(roomId: number) {
  const queryClient = useQueryClient()
  const hasMarkedRead = useRef(false)

  const query = useInfiniteQuery({
    queryKey: ['chat', 'rooms', roomId, 'messages'],
    queryFn: ({ pageParam }) =>
      getChatMessages(roomId, pageParam !== undefined ? { before: pageParam } : undefined),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: () => undefined, // 최신 방향으로는 더 안 감 — 초기 로드가 이미 최신 20개
    getPreviousPageParam: (firstPage) =>
      firstPage.has_more ? firstPage.messages[0]?.message_id : undefined,
  })

  useEffect(() => {
    if (query.data && !hasMarkedRead.current) {
      hasMarkedRead.current = true
      queryClient.invalidateQueries({ queryKey: ['chat', 'rooms'] })
    }
  }, [query.data, queryClient])

  return query
}
