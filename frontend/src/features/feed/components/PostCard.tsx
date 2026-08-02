import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { formatRelativeTime } from '../format'
import { useToggleLike } from '../hooks'
import CommentListModal from './CommentListModal'
import LikeListModal from './LikeListModal'
import UserAvatar from './UserAvatar'
import type { PostSummary } from '../types'

/** 카드 미리보기용 발췌 — Markdown 문법 기호를 걷어낸 평문. */
function toExcerpt(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // 코드 블록
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // 이미지
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // 링크 → 텍스트만
    .replace(/^#{1,6}\s+/gm, '') // 헤딩
    .replace(/[*_`>~]/g, '') // 강조·인용 기호
    .replace(/\s+/g, ' ')
    .trim()
}

const MAX_VISIBLE_TAGS = 4

export default function PostCard({ post }: { post: PostSummary }) {
  const location = useLocation()
  const [isLikesOpen, setLikesOpen] = useState(false)
  const [isCommentsOpen, setCommentsOpen] = useState(false)
  const { mutate: toggleLike, isPending: isToggling } = useToggleLike()
  // PROJECT는 썸네일, CARD_NEWS는 첫 장을 커버로 쓴다.
  const cover =
    post.post_type === 'PROJECT'
      ? post.thumbnail_url
      : (post.image_urls[0] ?? null)
  const hiddenImageCount =
    post.post_type === 'CARD_NEWS' ? post.image_urls.length - 1 : 0
  const visibleTags = post.tech_stacks.slice(0, MAX_VISIBLE_TAGS)
  const hiddenTagCount = post.tech_stacks.length - visibleTags.length
  // 코드 블록·이미지만으로 이뤄진 글은 마크다운 기호를 걷어내면 빈 문자열이 된다.
  // 그대로 렌더하면 mt-3 여백만 있는 빈 <p>가 남는다. 문단을 지우는 대신 대체 문구를
  // 넣어, 카드가 "본문을 못 불러온 것"처럼 보이지 않게 한다.
  const excerpt = toExcerpt(post.content)

  return (
    <article className="border-line bg-surface rounded-xl border p-4">
      {/* 콘텐츠 영역만 상세로 이동 — 좋아요·댓글 버튼은 Link 밖이라 클릭이 새지 않는다. */}
      <Link
        to={`/posts/${post.post_id}`}
        // 상세는 피드 위 모달 오버레이로 열린다 — PostDetailPage가 background 유무로 분기.
        state={{ background: location }}
        className="block"
      >
        <div className="flex items-center gap-3">
          <UserAvatar user={post.author} />
          <div className="min-w-0 flex-1">
            <p className="text-ink truncate text-sm font-semibold">
              {post.author.nickname}
            </p>
            <p className="text-ink-subtle text-xs">
              <time dateTime={post.created_at}>
                {formatRelativeTime(post.created_at)}
              </time>
            </p>
          </div>
          <span className="bg-brand-subtle text-brand shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium">
            {post.post_type === 'PROJECT' ? '프로젝트' : '카드뉴스'}
          </span>
        </div>

        <p
          className={`mt-3 line-clamp-3 text-sm leading-relaxed ${
            excerpt ? 'text-ink' : 'text-ink-subtle'
          }`}
        >
          {excerpt || '본문 미리보기가 없는 글입니다.'}
        </p>

        {cover && (
          <div className="relative mt-3 overflow-hidden rounded-lg">
            <img
              src={cover}
              alt=""
              loading="lazy"
              className="bg-surface-muted aspect-video w-full object-cover"
            />
            {hiddenImageCount > 0 && (
              <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                +{hiddenImageCount}
              </span>
            )}
          </div>
        )}

        {visibleTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="bg-surface-muted text-ink-muted rounded-full px-2.5 py-0.5 text-xs"
              >
                {tag}
              </span>
            ))}
            {hiddenTagCount > 0 && (
              <span className="text-ink-subtle px-1 py-0.5 text-xs">
                +{hiddenTagCount}
              </span>
            )}
          </div>
        )}
      </Link>

      <div className="mt-3 flex items-center gap-3 text-sm">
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
        <button
          type="button"
          onClick={() => setCommentsOpen(true)}
          className="text-ink-muted hover:text-ink rounded text-xs"
        >
          댓글 {post.comment_count}
        </button>
      </div>

      {isLikesOpen && (
        <LikeListModal postId={post.post_id} onClose={() => setLikesOpen(false)} />
      )}
      {isCommentsOpen && (
        <CommentListModal
          postId={post.post_id}
          onClose={() => setCommentsOpen(false)}
        />
      )}
    </article>
  )
}
