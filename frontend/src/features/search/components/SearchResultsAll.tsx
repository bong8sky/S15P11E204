import type { ReactNode } from 'react'
import { getErrorMessage } from '@/api/errors'
import { useSearchAll } from '../hooks'
import { PostRow, StackRow, UserRow } from './ResultRows'
import type { SearchTabType } from '../types'

/** ALL 탭 — 카테고리별 상위 3건 그룹 + '더보기'(해당 탭으로 전환). */
export default function SearchResultsAll({
  keyword,
  onMore,
  onResultClick,
}: {
  keyword: string
  onMore: (type: SearchTabType) => void
  onResultClick: (clickedId: number) => void
}) {
  const { data, isPending, isError, error, refetch } = useSearchAll(keyword)

  if (isPending) {
    return (
      <p className="text-ink-subtle py-16 text-center text-sm">검색 중...</p>
    )
  }
  if (isError) {
    return (
      <div className="py-16 text-center">
        <p className="text-danger text-sm">
          {getErrorMessage(error, '검색에 실패했습니다.')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="border-line hover:bg-surface-muted mt-3 rounded-lg border px-4 py-2 text-sm"
        >
          다시 시도
        </button>
      </div>
    )
  }

  // 서버가 상위 N건으로 안 잘라주고 전체를 다 준다(types.ts의 SearchAllResponse 주석
  // 참고) — 여기서 3건으로 잘라 보여주고, 실제로 더 있으면(길이 > 3) 더보기를 노출한다.
  const MAX_PREVIEW = 3
  const { users, posts, tech_stack_posts: stacks } = data
  const isEmpty = users.length === 0 && posts.length === 0 && stacks.length === 0
  if (isEmpty) {
    return (
      <p className="text-ink-subtle py-16 text-center text-sm">
        검색 결과가 없어요.
      </p>
    )
  }

  return (
    <div className="mt-2 flex flex-col gap-4">
      {users.length > 0 && (
        <Section
          title="사용자"
          hasMore={users.length > MAX_PREVIEW}
          onMore={() => onMore('USER')}
        >
          {users.slice(0, MAX_PREVIEW).map((user) => (
            <li key={user.user_id}>
              <UserRow user={user} onClick={() => onResultClick(user.user_id)} />
            </li>
          ))}
        </Section>
      )}
      {posts.length > 0 && (
        <Section
          title="게시물"
          hasMore={posts.length > MAX_PREVIEW}
          onMore={() => onMore('POST')}
        >
          {posts.slice(0, MAX_PREVIEW).map((post) => (
            <li key={post.post_id}>
              <PostRow post={post} onClick={() => onResultClick(post.post_id)} />
            </li>
          ))}
        </Section>
      )}
      {stacks.length > 0 && (
        <Section
          title="기술스택"
          hasMore={stacks.length > MAX_PREVIEW}
          onMore={() => onMore('TECH_STACK')}
        >
          {stacks.slice(0, MAX_PREVIEW).map((item) => (
            <li key={item.post_id}>
              <StackRow item={item} onClick={() => onResultClick(item.post_id)} />
            </li>
          ))}
        </Section>
      )}
    </div>
  )
}

function Section({
  title,
  hasMore,
  onMore,
  children,
}: {
  title: string
  hasMore: boolean
  onMore: () => void
  children: ReactNode
}) {
  return (
    <section>
      <div className="flex items-center justify-between px-3">
        <h2 className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
          {title}
        </h2>
        {hasMore && (
          <button
            type="button"
            onClick={onMore}
            className="text-brand hover:text-brand-hover text-xs font-medium transition-colors"
          >
            더보기
          </button>
        )}
      </div>
      <ul className="mt-1">{children}</ul>
    </section>
  )
}
