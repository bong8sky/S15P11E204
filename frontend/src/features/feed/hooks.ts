import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { InfiniteData } from '@tanstack/react-query'
import { uploadFile } from '@/api/files'
import { useAuthStore } from '@/stores/useAuthStore'
import {
  analyzeProject,
  createComment,
  createPost,
  generateAiSummary,
  getGithubRepos,
  getLikedPosts,
  getPostComments,
  getPostDetail,
  getPostLikes,
  getPosts,
  toggleLike,
} from './api'
import type {
  FeedItem,
  FeedResponse,
  LikedPostsResponse,
  PostComment,
  PostCommentsResponse,
  PostCreateRequest,
  PostDetailResponse,
  PostType,
} from './types'

/** 피드 무한 스크롤 페이지 크기 (명세: 피드 10). */
const FEED_PAGE_SIZE = 10
/** 댓글 페이지 크기 (명세: 댓글 5). */
const COMMENT_PAGE_SIZE = 5
/** 좋아요 목록 페이지 크기 — 명세에 없어 댓글(5)과 같게 맞춤. */
const LIKE_PAGE_SIZE = 5
/** 좋아요한 게시물 페이지 크기 (백엔드 UserLikedPostController 기본값 20과 동일). */
const LIKED_POSTS_PAGE_SIZE = 20

/** 메인 피드 무한 스크롤. postType이 없으면 전체. */
export function useFeed(postType?: PostType) {
  return useInfiniteQuery({
    queryKey: ['posts', 'feed', postType ?? 'ALL'],
    queryFn: ({ pageParam }) =>
      getPosts({ cursor: pageParam, size: FEED_PAGE_SIZE, post_type: postType }),
    initialPageParam: undefined as number | undefined,
    // 피드만 페이징 정보가 page_info로 중첩돼 온다 (다른 목록은 최상위 next_cursor/has_next).
    getNextPageParam: (lastPage) =>
      lastPage.page_info.has_next
        ? (lastPage.page_info.next_cursor ?? undefined)
        : undefined,
  })
}

/** 업로드할 파일 하나. 이미 업로드에 성공했다면 uploadedUrl이 있다. */
export interface UploadTarget {
  file: File
  uploadedUrl?: string
}

export interface SubmitPostInput {
  /** 업로드 URL을 제외한 요청 본문 — 파일 업로드가 끝나면 합쳐서 보낸다. */
  base: Omit<PostCreateRequest, 'thumbnail_url' | 'image_urls'>
  /** PROJECT 썸네일 (선택). */
  thumbnail?: UploadTarget
  /** CARD_NEWS 이미지 — 배열 순서가 그대로 display_order다. */
  images?: UploadTarget[]
  /** 업로드가 끝난 파일의 URL을 폼 상태로 되돌린다 — 게시 실패 후 재시도 때 같은 파일을 다시 올리지 않기 위함. */
  onUploaded: (target: UploadTarget, url: string) => void
}

/**
 * 게시물 제출 — 파일 업로드부터 생성까지 한 뮤테이션.
 * 게시 확정 시에만 업로드한다 (시퀀스의 Orphan File 방지 흐름). 업로드 성공분은
 * onUploaded로 즉시 기록되므로, createPost가 실패해도 재시도에서 재업로드하지 않는다.
 */
export function useSubmitPost() {
  const queryClient = useQueryClient()
  const myUserId = useAuthStore((s) => s.userId)
  return useMutation({
    // 게시 성공 시 피드 목록을 무효화해 새 글이 최상단에 보이게 한다.
    // 프로필 하단 게시글 그리드(['users', myUserId, 'posts'])도 같이 무효화한다 —
    // 예전엔 피드만 무효화해서, 글을 쓰고 내 프로필로 가면 staleTime(30초) 안에는
    // 옛 캐시가 그대로 보여 "게시물이 프로필에 안 올라간다"로 보이는 버그가 있었다.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['posts', 'feed'] })
      if (myUserId !== null) {
        void queryClient.invalidateQueries({ queryKey: ['users', myUserId, 'posts'] })
      }
    },
    mutationFn: async ({ base, thumbnail, images, onUploaded }: SubmitPostInput) => {
      const uploadOnce = async (target: UploadTarget) => {
        if (target.uploadedUrl) return target.uploadedUrl
        const url = await uploadFile(target.file)
        onUploaded(target, url)
        return url
      }
      const request: PostCreateRequest = { ...base }
      if (thumbnail) request.thumbnail_url = await uploadOnce(thumbnail)
      // Promise.all은 결과 순서를 보존한다 — 배열 순서 = display_order.
      if (images) request.image_urls = await Promise.all(images.map((i) => uploadOnce(i)))
      return createPost(request)
    },
  })
}

/** 캐시된 모든 피드 페이지에서 해당 게시물만 patch로 갱신한 사본을 만든다. */
function patchFeedPost(
  data: InfiniteData<FeedResponse> | undefined,
  postId: number,
  patch: (post: FeedItem) => Partial<FeedItem>,
) {
  if (!data) return data
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      feeds: page.feeds.map((post) =>
        post.post_id === postId ? { ...post, ...patch(post) } : post,
      ),
    })),
  }
}

/**
 * 좋아요 토글 — 낙관적 업데이트 (명세 확정 UX: 응답 전 즉시 반영, 실패 시 롤백).
 * 같은 글이 여러 캐시에 살 수 있어 전부 함께 고친다:
 *  - 피드 캐시(['posts','feed',*]) — 전체 탭·타입 탭
 *  - 상세 캐시(['posts','detail',id]) — 상세 모달
 *  - 좋아요한 게시물 목록(['users',myId,'liked-posts']) — 취소하면 즉시 목록에서 빠지고,
 *    새로 누르면 서버가 만든 like_id(커서)를 모르므로 무효화로 다시 받아온다.
 */
export function useToggleLike() {
  const queryClient = useQueryClient()
  const myUserId = useAuthStore((s) => s.userId)
  const likedPostsKey = ['users', myUserId, 'liked-posts'] as const
  return useMutation({
    mutationFn: toggleLike,
    onMutate: async (postId) => {
      // 진행 중인 refetch가 낙관적 반영을 옛 서버 값으로 덮지 않게 멈춘다.
      await queryClient.cancelQueries({ queryKey: ['posts', 'feed'] })
      await queryClient.cancelQueries({ queryKey: ['posts', 'detail', postId] })
      await queryClient.cancelQueries({ queryKey: likedPostsKey })
      const previous = queryClient.getQueriesData<InfiniteData<FeedResponse>>({
        queryKey: ['posts', 'feed'],
      })
      const previousDetail = queryClient.getQueryData<PostDetailResponse>([
        'posts',
        'detail',
        postId,
      ])
      const previousLiked = queryClient.getQueryData<InfiniteData<LikedPostsResponse>>(
        likedPostsKey,
      )
      queryClient.setQueriesData<InfiniteData<FeedResponse>>(
        { queryKey: ['posts', 'feed'] },
        (old) =>
          patchFeedPost(old, postId, (post) => ({
            is_liked: !post.is_liked,
            like_count: post.like_count + (post.is_liked ? -1 : 1),
          })),
      )
      queryClient.setQueryData<PostDetailResponse>(
        ['posts', 'detail', postId],
        (old) =>
          old && {
            ...old,
            is_liked: !old.is_liked,
            like_count: old.like_count + (old.is_liked ? -1 : 1),
          },
      )
      // 좋아요 취소라면 목록에서 즉시 뺀다. (누르는 쪽은 like_id를 몰라 onSuccess에서 무효화)
      queryClient.setQueryData<InfiniteData<LikedPostsResponse>>(
        likedPostsKey,
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              items: page.items.filter((item) => item.post_id !== postId),
            })),
          },
      )
      return { previous, previousDetail, previousLiked }
    },
    onError: (_error, postId, context) => {
      for (const [queryKey, data] of context?.previous ?? [])
        queryClient.setQueryData(queryKey, data)
      if (context?.previousDetail) {
        queryClient.setQueryData(['posts', 'detail', postId], context.previousDetail)
      }
      if (context?.previousLiked) {
        queryClient.setQueryData(likedPostsKey, context.previousLiked)
      }
    },
    // 성공하면 서버가 계산한 최종 값으로 맞춘다 (다른 사용자의 좋아요와 경합 대비).
    onSuccess: (data, postId) => {
      queryClient.setQueriesData<InfiniteData<FeedResponse>>(
        { queryKey: ['posts', 'feed'] },
        (old) => patchFeedPost(old, postId, () => data),
      )
      queryClient.setQueryData<PostDetailResponse>(
        ['posts', 'detail', postId],
        (old) => old && { ...old, ...data },
      )
      // 새로 좋아요를 눌렀다면 목록 맨 앞에 들어가야 하는데, 커서인 like_id는 서버만
      // 안다 — 항목을 지어내는 대신 무효화로 정본을 다시 받는다.
      if (data.is_liked) {
        void queryClient.invalidateQueries({ queryKey: likedPostsKey })
      }
    },
  })
}

/** 좋아요 목록 모달이 열려 있는 동안만 마운트되므로, 마운트 = 조회 시작이다. */
export function usePostLikes(postId: number) {
  return useInfiniteQuery({
    queryKey: ['posts', 'likes', postId],
    queryFn: ({ pageParam }) =>
      getPostLikes(postId, { cursor: pageParam, size: LIKE_PAGE_SIZE }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.has_next ? (lastPage.next_cursor ?? undefined) : undefined,
  })
}

/** 댓글 목록 모달이 열려 있는 동안만 마운트되므로, 마운트 = 조회 시작이다. */
export function usePostComments(postId: number) {
  return useInfiniteQuery({
    queryKey: ['posts', 'comments', postId],
    queryFn: ({ pageParam }) =>
      getPostComments(postId, { cursor: pageParam, size: COMMENT_PAGE_SIZE }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.has_next ? (lastPage.next_cursor ?? undefined) : undefined,
  })
}

/** 내가 좋아요한 게시물 — 커서(like_id) 무한 스크롤, 좋아요 누른 최신순. */
export function useLikedPosts(userId: number | null) {
  return useInfiniteQuery({
    queryKey: ['users', userId, 'liked-posts'],
    queryFn: ({ pageParam }) =>
      getLikedPosts(userId!, { cursor: pageParam, size: LIKED_POSTS_PAGE_SIZE }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) =>
      lastPage.has_next ? (lastPage.next_cursor ?? undefined) : undefined,
    // 부팅 직후 userId가 아직 없을 수 있다(silent refresh 중) — 채워지면 자동 시작.
    enabled: userId !== null,
  })
}

/** 게시글 상세 — 상세 모달이 열려 있는 동안만 마운트되므로, 마운트 = 조회 시작이다. */
export function usePostDetail(postId: number) {
  return useQuery({
    queryKey: ['posts', 'detail', postId],
    queryFn: () => getPostDetail(postId),
    // URL 파라미터가 숫자가 아니면(NaN) 요청 자체를 보내지 않는다 — 아래 컴포넌트가 에러 UI를 그린다.
    enabled: Number.isFinite(postId),
  })
}

/**
 * 댓글 작성 — 낙관적 업데이트 (명세 확정 UX: 응답 전 즉시 반영, 실패 시 롤백).
 * 댓글 목록 첫 페이지에 임시 항목을 끼워 넣고, 피드·상세의 comment_count도 +1 한다.
 * 성공하면 임시 항목만 서버가 준 진짜 댓글로 교체한다 (목록 refetch 없음).
 */
export function useCreateComment(postId: number) {
  const queryClient = useQueryClient()
  const myUserId = useAuthStore((s) => s.userId)
  return useMutation({
    mutationFn: (content: string) => createComment(postId, { content }),
    onMutate: async (content) => {
      await queryClient.cancelQueries({ queryKey: ['posts', 'comments', postId] })
      await queryClient.cancelQueries({ queryKey: ['posts', 'feed'] })
      await queryClient.cancelQueries({ queryKey: ['posts', 'detail', postId] })
      const previousComments = queryClient.getQueryData<
        InfiniteData<PostCommentsResponse>
      >(['posts', 'comments', postId])
      const previousFeed = queryClient.getQueriesData<InfiniteData<FeedResponse>>({
        queryKey: ['posts', 'feed'],
      })
      const previousDetail = queryClient.getQueryData<PostDetailResponse>([
        'posts',
        'detail',
        postId,
      ])
      // 작성자 표시는 내 프로필 캐시에서 빌린다 — 서버 응답이 오면 어차피 교체된다.
      const myProfile =
        myUserId !== null
          ? queryClient.getQueryData<{
              nickname: string | null
              profile_image_url: string | null
            }>(['users', myUserId])
          : undefined
      const optimistic: PostComment = {
        // 음수 임시 id — 서버 id와 절대 겹치지 않고, React key로도 안전하다.
        comment_id: -Date.now(),
        author: {
          user_id: myUserId ?? -1,
          nickname: myProfile?.nickname ?? '나',
          profile_image_url: myProfile?.profile_image_url ?? null,
        },
        content,
        created_at: new Date().toISOString(),
      }
      queryClient.setQueryData<InfiniteData<PostCommentsResponse>>(
        ['posts', 'comments', postId],
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page, index) =>
              // 최신순 목록이므로 첫 페이지 맨 앞이 "방금 단 댓글" 자리다.
              index === 0 ? { ...page, comments: [optimistic, ...page.comments] } : page,
            ),
          },
      )
      queryClient.setQueriesData<InfiniteData<FeedResponse>>(
        { queryKey: ['posts', 'feed'] },
        (old) =>
          patchFeedPost(old, postId, (post) => ({
            comment_count: post.comment_count + 1,
          })),
      )
      queryClient.setQueryData<PostDetailResponse>(
        ['posts', 'detail', postId],
        (old) => old && { ...old, comment_count: old.comment_count + 1 },
      )
      return { previousComments, previousFeed, previousDetail, optimisticId: optimistic.comment_id }
    },
    onError: (_error, _content, context) => {
      if (!context) return
      queryClient.setQueryData(['posts', 'comments', postId], context.previousComments)
      for (const [queryKey, data] of context.previousFeed)
        queryClient.setQueryData(queryKey, data)
      queryClient.setQueryData(['posts', 'detail', postId], context.previousDetail)
    },
    onSuccess: (created, _content, context) => {
      queryClient.setQueryData<InfiniteData<PostCommentsResponse>>(
        ['posts', 'comments', postId],
        (old) =>
          old && {
            ...old,
            pages: old.pages.map((page) => ({
              ...page,
              comments: page.comments.map((comment) =>
                comment.comment_id === context.optimisticId ? created : comment,
              ),
            })),
          },
      )
    },
  })
}

/**
 * AI 요약 생성. 성공하면 상세 캐시의 summary(서버 키 기준)를 채운다 — 이후 버튼은
 * 접기/펼치기만 하고 다시 부르지 않는다 (usePostDetail의 데이터가 곧 버튼 상태).
 */
export function useGenerateAiSummary(postId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => generateAiSummary(postId),
    onSuccess: ({ summary }) => {
      queryClient.setQueryData<PostDetailResponse>(
        ['posts', 'detail', postId],
        (old) => old && { ...old, summary },
      )
    },
  })
}

/** 저장소 피커가 열려 있는 동안만 마운트되므로, 마운트 = 조회 시작이다. */
export function useGithubRepos() {
  return useQuery({
    queryKey: ['github', 'repos'],
    queryFn: getGithubRepos,
  })
}

export function useAnalyzeProject() {
  return useMutation({
    mutationFn: analyzeProject,
  })
}
