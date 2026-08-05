import { Link } from 'react-router-dom'
import UserAvatar from '@/components/UserAvatar'
import { toExcerpt } from '@/features/feed/format'
import type { SearchPostItem, SearchStackItem, SearchUserItem } from '../types'

/**
 * 검색 결과 행 3종 — ALL 그룹 뷰와 카테고리 탭 뷰가 같이 쓴다.
 * onClick은 지금은 no-op다(SearchView.tsx의 trackClick 참고 — 백엔드가 검색 실행
 * 시점에 이미 자동 기록해서 클릭 시점엔 더 할 일이 없다). preventDefault 없이 Link
 * 이동과 나란히 실행되는 자리라, 나중에 클릭 신호가 다시 필요해져도 이동을 막지 않는다.
 */

const ROW_CLASS =
  'hover:bg-surface-muted flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors'

export function UserRow({
  user,
  onClick,
}: {
  user: SearchUserItem
  onClick: () => void
}) {
  return (
    <Link to={`/users/${user.user_id}`} onClick={onClick} className={ROW_CLASS}>
      <UserAvatar user={user} />
      <span className="text-ink min-w-0 truncate text-sm font-medium">
        {user.nickname}
      </span>
    </Link>
  )
}

/** 게시물·기술스택 행이 공유하는 썸네일 — 없으면 회색 자리표시자. */
function Thumbnail({ url }: { url: string | null }) {
  if (!url) {
    return (
      <span
        aria-hidden
        className="bg-surface-muted text-ink-subtle flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-xs"
      >
        Aa
      </span>
    )
  }
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      className="bg-surface-muted h-12 w-12 shrink-0 rounded-lg object-cover"
    />
  )
}

export function PostRow({
  post,
  onClick,
}: {
  post: SearchPostItem
  onClick: () => void
}) {
  return (
    <Link to={`/posts/${post.post_id}`} onClick={onClick} className={ROW_CLASS}>
      <Thumbnail url={post.thumbnail_url} />
      <span className="min-w-0 flex-1">
        <span className="text-ink line-clamp-2 text-sm leading-snug">
          {toExcerpt(post.content_preview) || '본문 미리보기가 없는 글입니다.'}
        </span>
        <span className="text-ink-subtle mt-0.5 block text-xs">
          {post.author.nickname}
        </span>
      </span>
    </Link>
  )
}

export function StackRow({
  item,
  onClick,
}: {
  item: SearchStackItem
  onClick: () => void
}) {
  return (
    <Link to={`/posts/${item.post_id}`} onClick={onClick} className={ROW_CLASS}>
      <Thumbnail url={item.thumbnail_url} />
      <span className="min-w-0 flex-1">
        <span className="text-ink line-clamp-1 text-sm leading-snug">
          {toExcerpt(item.content_preview) || '본문 미리보기가 없는 글입니다.'}
        </span>
        <span className="mt-1 flex flex-wrap gap-1">
          {item.matched_stacks.map((stack) => (
            <span
              key={stack}
              className="bg-brand-subtle text-brand rounded-full px-2 py-0.5 text-xs font-medium"
            >
              {stack}
            </span>
          ))}
        </span>
      </span>
    </Link>
  )
}
