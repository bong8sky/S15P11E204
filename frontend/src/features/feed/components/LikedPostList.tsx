import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '@/api/errors'
import Modal from '@/components/Modal'
import UserAvatar from '@/components/UserAvatar'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useAuthStore } from '@/stores/useAuthStore'
import { formatRelativeTime, toExcerpt } from '../format'
import { useLikedPosts, useToggleLike } from '../hooks'
import type { LikedPostItem } from '../types'

/**
 * 좋아요 목록 — 내가 좋아요한 게시물 모음 (좋아요 누른 최신순, 20개씩 무한 스크롤).
 *
 * 항목 클릭은 게시글 상세 모달(/posts/:postId)로, 하트는 좋아요 취소로 간다.
 * 취소는 실수로 목록에서 사라지는 걸 막기 위해 확인 다이얼로그를 거친다 — 확인하면
 * useToggleLike가 목록에서 낙관적으로 빼고, 실패 시 되돌린다.
 *
 * 분류 탭(전체/프로젝트/카드뉴스)은 실제 API에 post_type 파라미터가 없어 아직 없다.
 * 백엔드에 파라미터를 요청해둔 상태로, 생기면 피드(FeedList)와 같은 탭 패턴을 붙인다.
 */
export default function LikedPostList() {
  const myUserId = useAuthStore((s) => s.userId)
  const [unlikeTarget, setUnlikeTarget] = useState<LikedPostItem | null>(null)
  const { mutate: toggleLike } = useToggleLike()
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useLikedPosts(myUserId)
  const items = data?.pages.flatMap((page) => page.items) ?? []
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <h1 className="text-ink text-lg font-bold tracking-tight">좋아요 목록</h1>
      <p className="text-ink-subtle mt-0.5 text-sm">내가 좋아요한 게시물</p>

      {isPending ? (
        <p className="text-ink-subtle py-16 text-center text-sm">
          좋아요 목록을 불러오는 중...
        </p>
      ) : isError ? (
        <div className="py-16 text-center">
          <p className="text-danger text-sm">
            {getErrorMessage(error, '좋아요 목록을 불러오지 못했습니다.')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="border-line hover:bg-surface-muted mt-3 rounded-lg border px-4 py-2 text-sm"
          >
            다시 시도
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-ink font-semibold">좋아요한 게시물이 없어요</p>
          <p className="text-ink-subtle mt-1 text-sm leading-relaxed break-keep">
            마음에 드는 프로젝트나 카드뉴스에 하트를 누르면 여기에 모여요.
          </p>
          <Link
            to="/"
            className="border-line hover:bg-surface-muted mt-4 inline-block rounded-lg border px-4 py-2 text-sm"
          >
            피드 둘러보기
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-4 flex flex-col gap-3">
            {items.map((item) => (
              <li key={item.like_id}>
                <LikedPostRow item={item} onUnlike={() => setUnlikeTarget(item)} />
              </li>
            ))}
          </ul>
          <div ref={sentinelRef} aria-hidden className="h-px" />
          {isFetchingNextPage && (
            <p className="text-ink-subtle py-4 text-center text-sm">더 불러오는 중...</p>
          )}
        </>
      )}

      {unlikeTarget && (
        <Modal
          onClose={() => setUnlikeTarget(null)}
          label="좋아요 취소"
          className="max-w-sm"
        >
          <p className="text-ink font-semibold">좋아요 취소</p>
          <p className="text-ink-muted mt-2 text-sm leading-relaxed break-keep">
            {unlikeTarget.author_nickname}님 게시물의 좋아요를 취소합니다. 이 게시물은
            좋아요 목록에서 사라져요.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUnlikeTarget(null)}
              className="border-line hover:bg-surface-muted rounded-lg border px-4 py-2 text-sm"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                toggleLike(unlikeTarget.post_id)
                setUnlikeTarget(null)
              }}
              className="bg-brand hover:bg-brand-hover rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              확인
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

/** 목록 한 줄 — 콘텐츠 영역은 상세로 가는 Link, 하트는 Link 밖이라 클릭이 새지 않는다. */
function LikedPostRow({
  item,
  onUnlike,
}: {
  item: LikedPostItem
  onUnlike: () => void
}) {
  const excerpt = toExcerpt(item.content)
  return (
    <article className="border-line bg-surface flex items-start gap-2 rounded-xl border p-4">
      <Link to={`/posts/${item.post_id}`} className="flex min-w-0 flex-1 gap-3">
        {item.thumbnail_url && (
          <img
            src={item.thumbnail_url}
            alt=""
            loading="lazy"
            className="bg-surface-muted h-20 w-28 shrink-0 rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <UserAvatar
              user={{
                nickname: item.author_nickname,
                profile_image_url: item.author_profile_image_url,
              }}
              className="h-6 w-6"
            />
            <span className="text-ink min-w-0 truncate text-sm font-semibold">
              {item.author_nickname}
            </span>
            <span className="bg-brand-subtle text-brand shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium">
              {item.post_type === 'PROJECT' ? '프로젝트' : '카드뉴스'}
            </span>
          </div>
          <p
            className={`mt-1.5 line-clamp-2 text-sm leading-relaxed ${
              excerpt ? 'text-ink' : 'text-ink-subtle'
            }`}
          >
            {excerpt || '본문 미리보기가 없는 글입니다.'}
          </p>
          <p className="text-ink-subtle mt-1.5 text-xs tabular-nums">
            ♥ {item.like_count} · 댓글 {item.comment_count} ·{' '}
            <time dateTime={item.liked_at}>{formatRelativeTime(item.liked_at)}</time>{' '}
            좋아요
          </p>
        </div>
      </Link>
      <button
        type="button"
        onClick={onUnlike}
        aria-label={`${item.author_nickname}님 게시물 좋아요 취소`}
        title="좋아요 취소"
        className="text-danger hover:bg-danger/10 shrink-0 rounded-lg p-1.5 transition-colors"
      >
        ♥
      </button>
    </article>
  )
}
