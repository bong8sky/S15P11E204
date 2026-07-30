import { useState } from 'react'
import { getErrorMessage } from '@/api/errors'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useFeed } from '../hooks'
import PostCard from './PostCard'
import type { PostType } from '../types'

/** 카테고리 탭 — value가 undefined면 전체(post_type 파라미터 생략). */
const TABS: { value: PostType | undefined; label: string }[] = [
  { value: undefined, label: '전체' },
  { value: 'PROJECT', label: '프로젝트' },
  { value: 'CARD_NEWS', label: '카드뉴스' },
]

/** 메인 피드 — 카테고리 탭 + 무한 스크롤 목록. */
export default function FeedList() {
  const [postType, setPostType] = useState<PostType | undefined>(undefined)
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeed(postType)
  const posts = data?.pages.flatMap((page) => page.posts) ?? []
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <div className="border-line flex gap-1 rounded-lg border p-1" role="tablist">
        {TABS.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={postType === value}
            onClick={() => setPostType(value)}
            className={[
              'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              postType === value
                ? 'bg-brand text-white'
                : 'text-ink-muted hover:bg-surface-muted',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {isPending ? (
        <p className="text-ink-subtle py-16 text-center text-sm">
          피드를 불러오는 중...
        </p>
      ) : isError ? (
        <div className="py-16 text-center">
          <p className="text-danger text-sm">
            {getErrorMessage(error, '피드를 불러오지 못했습니다.')}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="border-line hover:bg-surface-muted mt-3 rounded-lg border px-4 py-2 text-sm"
          >
            다시 시도
          </button>
        </div>
      ) : posts.length === 0 ? (
        <p className="text-ink-subtle py-16 text-center text-sm">
          아직 게시물이 없습니다. 첫 게시물을 작성해보세요!
        </p>
      ) : (
        <>
          <ul className="mt-4 flex flex-col gap-3">
            {posts.map((post) => (
              <li key={post.post_id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
          {/* 무한 스크롤 센티널 — 뷰포트에 들어오면 다음 페이지를 받는다. */}
          <div ref={sentinelRef} aria-hidden className="h-px" />
          {isFetchingNextPage && (
            <p className="text-ink-subtle py-4 text-center text-sm">
              더 불러오는 중...
            </p>
          )}
        </>
      )}
    </div>
  )
}
