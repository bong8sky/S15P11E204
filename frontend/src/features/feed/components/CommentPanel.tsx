import { useState } from 'react'
import type { FormEvent } from 'react'
import { getErrorMessage } from '@/api/errors'
import Modal from '@/components/Modal'
import UserAvatar from '@/components/UserAvatar'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { formatRelativeTime } from '../format'
import {
  useCreateComment,
  useDeleteComment,
  useGenerateAiSummary,
  usePostComments,
  useToggleCommentLike,
  useToggleLike,
} from '../hooks'
import LikeListModal from './LikeListModal'
import MarkdownContent from './MarkdownContent'
import type { PostDetailResponse } from '../types'

/**
 * 게시글 상세 우측 패널 — 본문(Markdown) → AI 요약 → 태그 → 저장소 링크,
 * 아래로 댓글 무한 스크롤, 하단 고정으로 좋아요·댓글 수 + 댓글 입력.
 *
 * 댓글 작성은 낙관적 업데이트(useCreateComment) — 실패하면 목록이 롤백되고 입력창에
 * 내용이 복원돼 재전송할 수 있다 (명세 확정 UX).
 */
export default function CommentPanel({ post }: { post: PostDetailResponse }) {
  const [isLikesOpen, setLikesOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<number | null>(null)
  const { mutate: toggleLike, isPending: isToggling } = useToggleLike()
  const { mutate: submitComment } = useCreateComment(post.post_id)
  const { mutate: toggleCommentLike, isPending: isTogglingComment } = useToggleCommentLike(
    post.post_id,
  )
  const { mutate: removeComment } = useDeleteComment(post.post_id)

  function confirmDeleteComment() {
    if (confirmDeleteCommentId !== null) removeComment(confirmDeleteCommentId)
    setConfirmDeleteCommentId(null)
  }

  const {
    data,
    isPending: isCommentsPending,
    isError: isCommentsError,
    error: commentsError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePostComments(post.post_id)
  const comments = data?.pages.flatMap((page) => page.items) ?? []
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const content = draft.trim()
    if (!content) return
    // 낙관적 UX: 입력은 바로 비운다. 실패하면 onError가 내용을 되돌려 준다.
    setDraft('')
    setSubmitError(null)
    submitComment(content, {
      onError: () => {
        setDraft((current) => current || content)
        setSubmitError('댓글 등록에 실패했습니다. 다시 등록해주세요.')
      },
    })
  }

  return (
    <aside className="border-line flex min-h-0 flex-1 flex-col border-t md:w-[380px] md:flex-none md:border-t-0 md:border-l">
      {/* 본문·요약·댓글이 한 스크롤 영역이다 — 패널 폭이 좁아 영역을 더 쪼개면 답답해진다. */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <MarkdownContent>{post.content}</MarkdownContent>

        <AiSummarySection post={post} />

        {post.tech_stacks.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tech_stacks.map((tag) => (
              <span
                key={tag}
                className="bg-surface-muted text-ink-muted rounded-full px-2.5 py-0.5 text-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* 저장소 링크 — 작성 폼에서 받은 주소를 상세에서 되돌려준다.
            배포 사이트로 가는 길은 상단바 '새 창에서 열기'가 이미 있어 여기엔 두지 않는다. */}
        {post.github_url && (
          <a
            href={post.github_url}
            target="_blank"
            rel="noreferrer"
            className="text-ink-muted hover:text-ink group mt-3 flex min-w-0 items-center gap-1.5 text-xs"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span className="truncate font-mono group-hover:underline">
              {post.github_url.replace(/^https?:\/\/(www\.)?github\.com\//, '')}
            </span>
          </a>
        )}

        <hr className="border-line my-4" />

        <p className="text-ink text-sm font-semibold">댓글 {post.comment_count}</p>
        {isCommentsPending ? (
          <p className="text-ink-subtle py-8 text-center text-sm">불러오는 중...</p>
        ) : isCommentsError ? (
          <p className="text-danger py-8 text-center text-sm">
            {getErrorMessage(commentsError, '댓글을 불러오지 못했습니다.')}
          </p>
        ) : comments.length === 0 ? (
          <p className="text-ink-subtle py-8 text-center text-sm">
            아직 댓글이 없어요. 첫 댓글을 남겨보세요!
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
                  <div className="mt-1 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleCommentLike(comment.comment_id)}
                      disabled={isTogglingComment}
                      aria-pressed={comment.is_liked}
                      aria-label={comment.is_liked ? '댓글 좋아요 취소' : '댓글 좋아요'}
                      className={[
                        'rounded p-0.5 text-xs transition-colors',
                        comment.is_liked ? 'text-danger' : 'text-ink-subtle hover:text-danger',
                      ].join(' ')}
                    >
                      {comment.is_liked ? '♥' : '♡'}
                    </button>
                    {comment.like_count > 0 && (
                      <span className="text-ink-subtle text-[11px] tabular-nums">
                        {comment.like_count}
                      </span>
                    )}
                    {comment.is_mine && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCommentId(comment.comment_id)}
                        className="text-ink-subtle ml-1 text-[11px] hover:underline"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div ref={sentinelRef} aria-hidden className="h-px" />
        {isFetchingNextPage && (
          <p className="text-ink-subtle py-3 text-center text-sm">더 불러오는 중...</p>
        )}
      </div>

      {/* 하단 고정 — 좋아요·댓글 수 + 입력. PostCard와 같은 동작(토글 / 숫자는 목록 열기). */}
      <div className="border-line flex-none border-t px-4 py-2">
        <div className="flex items-center gap-3 text-sm">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleLike(post.post_id)}
              disabled={isToggling}
              aria-pressed={post.is_liked}
              aria-label={post.is_liked ? '좋아요 취소' : '좋아요'}
              className={[
                'rounded p-0.5 transition-colors',
                post.is_liked ? 'text-danger' : 'text-ink-subtle hover:text-danger',
              ].join(' ')}
            >
              {post.is_liked ? '♥' : '♡'}
            </button>
            <button
              type="button"
              onClick={() => setLikesOpen(true)}
              aria-label={`좋아요 ${post.like_count}명 보기`}
              className="text-ink-muted hover:text-ink rounded px-0.5 text-xs tabular-nums"
            >
              {post.like_count}
            </button>
          </div>
          <span className="text-ink-muted text-xs">댓글 {post.comment_count}</span>
        </div>
        {submitError && <p className="text-danger mt-1 text-xs">{submitError}</p>}
        <form onSubmit={handleSubmit} className="mt-1.5 mb-1 flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="댓글을 입력하세요"
            aria-label="댓글 입력"
            className="border-line bg-surface text-ink placeholder:text-ink-subtle focus:border-brand min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="bg-brand rounded-lg px-3.5 py-2 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
          >
            등록
          </button>
        </form>
      </div>

      {isLikesOpen && (
        <LikeListModal postId={post.post_id} onClose={() => setLikesOpen(false)} />
      )}

      {confirmDeleteCommentId !== null && (
        <Modal
          onClose={() => setConfirmDeleteCommentId(null)}
          label="댓글 삭제 확인"
          className="max-w-xs"
        >
          <p className="text-ink text-sm">댓글을 삭제할까요?</p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteCommentId(null)}
              className="border-line rounded-lg border px-3 py-1.5 text-sm hover:bg-surface-muted"
            >
              취소
            </button>
            <button
              type="button"
              onClick={confirmDeleteComment}
              className="bg-danger rounded-lg px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90"
            >
              삭제
            </button>
          </div>
        </Modal>
      )}
    </aside>
  )
}

/**
 * AI 요약 — 프로토타입의 4상태 버튼.
 * summary(서버 posts.ai_summary) 있음 → '요약 펼치기/접기' 토글 (생성 API 호출 없음)
 * 없음 → 'AI 요약' 클릭 시 생성 → 성공하면 상세 캐시에 저장돼 곧바로 '있음' 상태가 된다.
 */
function AiSummarySection({ post }: { post: PostDetailResponse }) {
  const [isOpen, setOpen] = useState(true)
  const {
    mutate: generate,
    isPending: isGenerating,
    isError: isGenerateError,
    error: generateError,
  } = useGenerateAiSummary(post.post_id)
  const summary = post.summary

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => (summary ? setOpen((open) => !open) : generate())}
        disabled={isGenerating}
        className="border-brand text-brand hover:bg-brand-subtle inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-colors disabled:opacity-60"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
        </svg>
        {isGenerating ? '요약 생성 중...' : summary ? (isOpen ? '요약 접기' : '요약 펼치기') : 'AI 요약'}
      </button>

      {isGenerateError && (
        <p className="text-danger mt-2 text-xs">
          {getErrorMessage(generateError, 'AI 요약 생성에 실패했습니다.')}{' '}
          <button type="button" onClick={() => generate()} className="underline">
            다시 시도
          </button>
        </p>
      )}

      {summary && isOpen && (
        <div className="bg-brand-subtle mt-2 rounded-lg p-3">
          <MarkdownContent>{summary}</MarkdownContent>
        </div>
      )}
    </div>
  )
}
