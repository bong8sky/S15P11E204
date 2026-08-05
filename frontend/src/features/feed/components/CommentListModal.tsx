import { getErrorMessage } from '@/api/errors'
import Modal from '@/components/Modal'
import UserAvatar from '@/components/UserAvatar'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { formatRelativeTime } from '../format'
import { usePostComments } from '../hooks'

/**
 * 댓글 목록 모달 — 작성순(오래된 것부터) 5개씩 무한 스크롤.
 * 작성·수정·삭제는 게시글 상세에서 구현한다 (여기는 빠르게 훑는 용도).
 */
export default function CommentListModal({
  postId,
  onClose,
}: {
  postId: number
  onClose: () => void
}) {
  const {
    data,
    isPending,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePostComments(postId)
  const comments = data?.pages.flatMap((page) => page.items) ?? []
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  return (
    <Modal onClose={onClose} label="댓글" className="max-h-[70vh] max-w-md overflow-y-auto">
      <p className="text-ink font-semibold">댓글</p>
      {isPending ? (
        <p className="text-ink-subtle py-8 text-center text-sm">불러오는 중...</p>
      ) : isError ? (
        <p className="text-danger py-8 text-center text-sm">
          {getErrorMessage(error, '댓글을 불러오지 못했습니다.')}
        </p>
      ) : comments.length === 0 ? (
        <p className="text-ink-subtle py-8 text-center text-sm">
          아직 댓글이 없어요.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-4">
          {comments.map((comment) => (
            <li key={comment.comment_id} className="flex gap-3">
              <UserAvatar user={comment.author} className="h-8 w-8" />
              <div className="min-w-0 flex-1">
                <p className="text-xs">
                  <span className="text-ink font-semibold">
                    {comment.author.nickname}
                  </span>
                  <span className="text-ink-subtle ml-1.5">
                    <time dateTime={comment.created_at}>
                      {formatRelativeTime(comment.created_at)}
                    </time>
                  </span>
                </p>
                <p className="text-ink mt-0.5 text-sm leading-relaxed break-words">
                  {comment.content}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div ref={sentinelRef} aria-hidden className="h-px" />
      {isFetchingNextPage && (
        <p className="text-ink-subtle py-3 text-center text-sm">더 불러오는 중...</p>
      )}
    </Modal>
  )
}
