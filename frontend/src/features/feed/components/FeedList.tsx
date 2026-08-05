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

/**
 * 피드 카드 스켈레톤 — 시안 상태 뷰(ListStates) 이식: 첫 로딩에 2장, 페이지 append에 1장.
 * PostCard와 같은 골격(작성자 행 → 제목 → 본문 줄 → 비주얼)으로 자리를 잡아 CLS를 막는다.
 */
function PostCardSkeleton() {
  return (
    <div className="border-line animate-pulse border-b pt-[34px] pb-[14px]" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="bg-line/60 h-12 w-12 rounded-full" />
        <div className="bg-line/60 h-4 w-24 rounded" />
      </div>
      <div className="bg-line/60 mt-5 h-7 w-3/4 rounded" />
      <div className="bg-line/60 mt-3 h-4 w-full rounded" />
      <div className="bg-line/60 mt-2 h-4 w-5/6 rounded" />
      <div className="bg-line/60 mt-[22px] aspect-video w-full rounded-[10px]" />
    </div>
  )
}

/**
 * 메인 피드 — 카테고리 탭 + 무한 스크롤 목록.
 * 시안(front.zip handoff) 이식: 620px 단일 컬럼, 카드 박스 대신 헤어라인 아티클,
 * 첫 로딩·다음 페이지는 스켈레톤. 우측 사이드 위젯(≥1280, 업적/추천)은 achievement
 * API 미정이라 이번 범위에서 제외(handoff-notes §5-2).
 */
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
  const posts = data?.pages.flatMap((page) => page.feeds) ?? []
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  return (
    <main className="relative mx-auto max-w-[620px] px-4 pt-[18px] pb-[118px] md:px-8 md:pt-[30px] md:pb-[140px]">
      {/* 시안 밑줄 탭 — 헤더(60/66px) 아래 스티키, 활성 탭만 브랜드색 밑줄 */}
      <div
        role="tablist"
        aria-label="피드 분류"
        className="border-line bg-surface-muted/[.92] sticky top-[60px] z-30 flex items-end justify-center gap-7 border-b backdrop-blur-lg md:top-[66px] md:gap-[38px]"
      >
        {TABS.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={postType === value}
            onClick={() => setPostType(value)}
            className={[
              '-mb-px border-b-2 px-0.5 py-3.5 text-sm font-semibold tracking-[-0.01em] transition-colors md:text-[15px]',
              postType === value
                ? 'border-brand text-ink'
                : 'text-ink/[.52] hover:text-ink border-transparent',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {isPending ? (
        <div>
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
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
          <ul>
            {posts.map((post) => (
              <li key={post.post_id}>
                <PostCard post={post} />
              </li>
            ))}
          </ul>
          {/* 무한 스크롤 센티널 — 뷰포트에 들어오면 다음 페이지를 받는다. */}
          <div ref={sentinelRef} aria-hidden className="h-px" />
          {/* 시안: 다음 페이지는 텍스트가 아니라 스켈레톤 카드를 append */}
          {isFetchingNextPage && <PostCardSkeleton />}
          {!hasNextPage && (
            <p className="text-ink/[.55] pt-10 text-center font-mono text-[12.5px] tracking-[0.05em]">
              — 새로운 소식을 모두 확인했어요 —
            </p>
          )}
        </>
      )}
    </main>
  )
}
