import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '@/api/errors'
import Modal from '@/components/Modal'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import { useAuthStore } from '@/stores/useAuthStore'
import { splitContent, toExcerpt } from '../format'
import { useLikedPosts, useToggleLike } from '../hooks'
import type { LikedPostItem, PostType } from '../types'

/**
 * 좋아요 목록 — 시안(front.zip handoff LikesPage) 이식: 정사각 3열 타일 그리드(gap 4px),
 * 호버 시 어두운 오버레이(제목·카운트), 우상단 하트 = 취소(확인 다이얼로그 → 토스트),
 * 셀은 중심에서 퍼지는 스태거(hw-cell)로 등장. 데이터·취소 흐름(20개 무한 스크롤,
 * useToggleLike 낙관 제거)은 기존 그대로.
 *
 * 시안과 다른 점 (실데이터 제약):
 * - 분류 탭(전체/프로젝트/카드뉴스)은 시안처럼 **클라이언트 필터** — 서버 API에
 *   post_type 파라미터가 없어서다(백엔드 요청해 둠). 서버 필터가 생기면 피드처럼
 *   쿼리 파라미터로 교체한다.
 * - 헤더 서브라인의 "N개 · 프로젝트 N · 카드뉴스 N" 전체 카운트는 뺐다 — 커서
 *   페이지네이션이라 전체 개수를 모른다(카운트 API도 없음, 계약 공백).
 * - 타일의 @handle·글리프 장식 → 닉네임·썸네일(없으면 유형 모노 라벨)로 대체.
 */
export default function LikedPostList() {
  const myUserId = useAuthStore((s) => s.userId)
  const [tab, setTab] = useState<PostType | undefined>(undefined)
  const [unlikeTarget, setUnlikeTarget] = useState<LikedPostItem | null>(null)
  const [toast, setToast] = useState<string | null>(null)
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
  const visible = items.filter((item) => !tab || item.post_type === tab)
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  // 토스트는 시안 노출 시간(2600ms) 뒤 자동으로 사라진다.
  useEffect(() => {
    if (toast === null) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const confirmUnlike = () => {
    if (!unlikeTarget) return
    toggleLike(unlikeTarget.post_id) // 낙관 제거 — 실패 시 useToggleLike가 되돌린다
    setUnlikeTarget(null)
    setToast('좋아요를 취소했어요.')
  }

  const TABS: { value: PostType | undefined; label: string }[] = [
    { value: undefined, label: '전체' },
    { value: 'PROJECT', label: '프로젝트' },
    { value: 'CARD_NEWS', label: '카드뉴스' },
  ]

  return (
    <main className="mx-auto max-w-[1120px] px-4 pt-[22px] pb-[112px] md:px-8 md:pt-[30px] md:pb-24">
      {/* 헤더 — 제목 + 우측 밑줄 탭 (시안 수치: 26px 제목, 헤어라인 하단) */}
      <div className="border-line flex flex-wrap items-end gap-3.5 border-b pb-[18px]">
        <div>
          <h1 className="text-ink text-[26px] font-bold tracking-[-0.02em]">
            좋아요 목록
          </h1>
          <p className="text-ink/[.64] mt-[7px] text-[13.5px]">내가 좋아요한 게시물</p>
        </div>
        <div
          role="group"
          aria-label="분류"
          className="-mb-[18px] ml-auto flex gap-[18px] self-end"
        >
          {TABS.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={[
                'min-h-11 border-b-2 px-0.5 pb-3.5 text-[14.5px] font-semibold tracking-[-0.01em] transition-colors',
                tab === value
                  ? 'border-brand text-ink'
                  : 'text-ink/[.52] hover:text-ink border-transparent',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isPending ? (
        <div className="grid grid-cols-3 gap-1 pt-5" aria-label="좋아요 목록 불러오는 중">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="bg-line/60 aspect-square animate-pulse" aria-hidden />
          ))}
        </div>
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
      ) : visible.length === 0 ? (
        // 빈 상태 — 시안 마크업(하트 원 아이콘 + 안내 + 피드 CTA). 탭 필터 결과 0도 같은 뷰.
        <div className="flex flex-col items-center px-5 pt-[76px] pb-10 text-center">
          <span className="border-line-strong bg-surface text-ink/[.5] flex h-16 w-16 items-center justify-center rounded-full border">
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
          </span>
          <h2 className="text-ink mt-[22px] text-[19px] font-bold">
            좋아요한 게시물이 없어요
          </h2>
          <p className="text-ink/[.64] mt-[9px] max-w-[320px] text-sm leading-[1.7] break-keep">
            마음에 드는 프로젝트나 카드뉴스에 하트를 누르면 여기에 모여요.
          </p>
          <Link
            to="/"
            className="border-line-strong hover:bg-surface-muted mt-[22px] rounded-lg border px-[18px] py-2.5 text-sm transition-colors"
          >
            피드 둘러보기
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1 pt-5">
            {visible.map((item, index) => (
              <LikedPostTile
                key={item.like_id}
                item={item}
                index={index}
                onUnlike={() => setUnlikeTarget(item)}
              />
            ))}
          </div>
          <div ref={sentinelRef} aria-hidden className="h-px" />
          {isFetchingNextPage && (
            <div className="grid grid-cols-3 gap-1 pt-1" aria-hidden>
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="bg-line/60 aspect-square animate-pulse" />
              ))}
            </div>
          )}
        </>
      )}

      {unlikeTarget && (
        <Modal
          onClose={() => setUnlikeTarget(null)}
          label="좋아요 취소"
          className="max-w-[420px]"
        >
          <h2 className="text-ink text-[19px] leading-[1.35] font-bold tracking-[-0.015em]">
            좋아요 취소
          </h2>
          <p className="text-ink/[.78] mt-3 text-sm leading-[1.7] break-keep">
            “{tileTitle(unlikeTarget)}” 게시물의 좋아요를 취소합니다. 이 게시물은
            좋아요 목록에서 사라져요.
          </p>
          <div className="mt-[26px] flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setUnlikeTarget(null)}
              className="border-line-strong hover:bg-surface-muted rounded-lg border px-5 py-2.5 text-sm transition-colors"
            >
              취소
            </button>
            <button
              type="button"
              onClick={confirmUnlike}
              className="bg-brand-subtle text-brand-strong border-brand-hover rounded-lg border px-6 py-2.5 text-sm font-semibold transition-colors"
            >
              확인
            </button>
          </div>
        </Modal>
      )}

      {/* 취소 토스트 — 시안 노출 2600ms. 승격은 두 번째 사용처가 생길 때(CLAUDE.md 배치 규칙). */}
      {toast && (
        <p
          role="status"
          aria-live="polite"
          className="bg-ink text-surface fixed bottom-[86px] left-1/2 z-[80] -translate-x-1/2 rounded-[10px] px-4 py-2.5 text-[13.5px] font-semibold shadow-lg md:bottom-6"
        >
          {toast}
        </p>
      )}
    </main>
  )
}

/** 타일 제목 — 본문 첫 헤딩(피드 카드와 같은 규칙), 없으면 발췌. 그마저 없으면 유형명. */
function tileTitle(item: LikedPostItem): string {
  const { title, body } = splitContent(item.content)
  return (
    title ||
    toExcerpt(body) ||
    (item.post_type === 'PROJECT' ? '프로젝트' : '카드뉴스')
  )
}

/**
 * 정사각 타일 — 시안 셀: 썸네일(없으면 중립 배경 + 유형 모노 라벨), 좌상단 닉네임,
 * hover 오버레이(제목 + ♥·댓글 카운트), 우상단 하트(취소). 등장은 그리드 중심(1,1)에서
 * 거리 비례 딜레이의 스태거.
 */
function LikedPostTile({
  item,
  index,
  onUnlike,
}: {
  item: LikedPostItem
  index: number
  onUnlike: () => void
}) {
  const title = tileTitle(item)
  const delay = Math.round(
    Math.hypot(Math.floor(index / 3) - 1, (index % 3) - 1) * 108,
  )
  return (
    <div className="hw-cell group relative" style={{ animationDelay: `${delay}ms` }}>
      <Link
        to={`/posts/${item.post_id}`}
        aria-label={`${title} 좋아요한 게시물`}
        className="border-line bg-surface-muted relative flex aspect-square items-center justify-center overflow-hidden border"
      >
        {item.thumbnail_url ? (
          <img
            src={item.thumbnail_url}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-ink/[.4] font-mono text-[13px] tracking-[0.1em]">
            {item.post_type === 'PROJECT' ? 'PROJECT' : 'CARD NEWS'}
          </span>
        )}
        <span className="text-ink/[.46] absolute top-2 left-2.5 max-w-[70%] truncate font-mono text-[10px] tracking-[0.06em] group-hover:opacity-0">
          {item.author_nickname}
        </span>
        {/* hover 오버레이 — 제목·카운트. 모바일(호버 없음)은 상세에서 확인하는 흐름. */}
        <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#17181b]/[.62] p-4 text-center text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <span className="line-clamp-2 text-[15px] font-bold tracking-[-0.01em] break-keep">
            {title}
          </span>
          <span className="flex gap-4 font-mono text-[12.5px] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </svg>
              {item.like_count}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
              </svg>
              {item.comment_count}
            </span>
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={onUnlike}
        aria-label={`${title} 좋아요 취소`}
        title="좋아요 취소"
        className="text-brand absolute top-2 right-[9px] z-[3] flex h-[26px] w-[26px] items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)] transition-transform hover:scale-110"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      </button>
    </div>
  )
}
