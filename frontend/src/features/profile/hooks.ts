import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createProfile,
  followUser,
  getFollowerCount,
  getFollowerList,
  getFollowingCount,
  getFollowingList,
  getUserProfile,
  unfollowUser,
} from './api'
import { useAuthStore } from '@/stores/useAuthStore'

export function useUserProfile(userId: number | undefined) {
  return useQuery({
    queryKey: ['users', userId],
    queryFn: () => getUserProfile(userId!),
    enabled: userId !== undefined,
  })
}

export function useCreateProfile() {
  const queryClient = useQueryClient()
  const myUserId = useAuthStore((s) => s.userId)

  return useMutation({
    mutationFn: createProfile,
    // 저장 성공 후 ProfilePage가 보던 캐시(['users', myUserId])가 그대로 남아있어서
    // 새로 저장한 내용이 화면에 반영이 안 되는 문제가 있었다. staleTime(30초) 안에는
    // 재요청을 안 하므로, 저장 직후 그 쿼리를 무효화해서 다음에 보일 때 새로 받아오게 한다.
    onSuccess: () => {
      if (myUserId !== null) {
        queryClient.invalidateQueries({ queryKey: ['users', myUserId] })
      }
    },
  })
}

export function useFollowerCount(userId: number | undefined) {
  return useQuery({
    queryKey: ['users', userId, 'followers', 'count'],
    queryFn: () => getFollowerCount(userId!),
    enabled: userId !== undefined,
  })
}

export function useFollowingCount(userId: number | undefined) {
  return useQuery({
    queryKey: ['users', userId, 'following', 'count'],
    queryFn: () => getFollowingCount(userId!),
    enabled: userId !== undefined,
  })
}

/**
 * 팔로우/언팔로우 토글.
 *
 * 초기 팔로우 여부를 서버에서 알 방법이 아직 없어(GET /api/users/{id}가 is_following을
 * 안 줌), 버튼의 on/off 상태 자체는 호출하는 쪽(FollowButton)이 로컬 state로 들고
 * false로 시작한다. 여기서는 그 토글 액션과, 화면에 보이는 팔로워 수만 낙관적으로
 * 갱신한다 (CLAUDE.md: 팔로우 토글은 onMutate/onError 롤백 패턴).
 */
export function useToggleFollow(userId: number) {
  const queryClient = useQueryClient()
  const countKey = ['users', userId, 'followers', 'count']

  return useMutation({
    mutationFn: (nextIsFollowing: boolean) =>
      nextIsFollowing ? followUser(userId) : unfollowUser(userId),
    onMutate: async (nextIsFollowing) => {
      await queryClient.cancelQueries({ queryKey: countKey })
      const previousCount = queryClient.getQueryData<number>(countKey)
      queryClient.setQueryData<number>(countKey, (count) =>
        count === undefined ? count : count + (nextIsFollowing ? 1 : -1),
      )
      return { previousCount }
    },
    onError: (_err, _nextIsFollowing, context) => {
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(countKey, context.previousCount)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: countKey })
    },
  })
}

export function useFollowingList(userId: number | undefined) {
  return useInfiniteQuery({
    queryKey: ['users', userId, 'following', 'list'],
    queryFn: ({ pageParam }) => getFollowingList(userId!, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.has_next ? (lastPage.next_cursor ?? undefined) : undefined,
    enabled: userId !== undefined,
  })
}

export function useFollowerList(userId: number | undefined) {
  return useInfiniteQuery({
    queryKey: ['users', userId, 'followers', 'list'],
    queryFn: ({ pageParam }) => getFollowerList(userId!, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.has_next ? (lastPage.next_cursor ?? undefined) : undefined,
    enabled: userId !== undefined,
  })
}
