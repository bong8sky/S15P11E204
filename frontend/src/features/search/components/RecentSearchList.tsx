import { getErrorMessage } from '@/api/errors'
import { useDeleteSearchHistory, useRecentSearches } from '../hooks'
import type { RecentSearch } from '../types'

/**
 * 최근 검색어 — SearchBar 포커스 시 드롭다운 오버레이 안에 보인다.
 * 저장은 서버가 검색 실행 시 자동으로 하므로(명세) 여기는 조회·삭제만 한다.
 */
export default function RecentSearchList({
  onSelect,
}: {
  /** 검색어를 누르면 그 keyword·type으로 검색을 복원한다. */
  onSelect: (recent: RecentSearch) => void
}) {
  const { data: recent, isPending, isError, error } = useRecentSearches()
  const { mutate: remove, isPending: isRemoving } = useDeleteSearchHistory()

  if (isPending) return null // 짧은 조회라 스피너 없이 빈 화면 유지 — 깜빡임 방지
  if (isError) {
    return (
      <p className="text-ink-subtle py-6 text-center text-sm">
        {getErrorMessage(error, '최근 검색어를 불러오지 못했습니다.')}
      </p>
    )
  }
  if (!recent || recent.length === 0) {
    return (
      <p className="text-ink-subtle py-6 text-center text-sm">
        게시물·사용자·기술스택을 검색해보세요.
      </p>
    )
  }

  return (
    <section>
      <div className="flex items-center justify-between px-3">
        <h2 className="text-ink-muted text-xs font-semibold tracking-wide uppercase">
          최근 검색어
        </h2>
        <button
          type="button"
          onClick={() => remove(undefined)}
          disabled={isRemoving}
          className="text-ink-subtle hover:text-ink text-xs transition-colors disabled:opacity-50"
        >
          전체 삭제
        </button>
      </div>
      <ul className="mt-1">
        {recent.map((item) => (
          <li key={item.history_id} className="flex items-center">
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="text-ink hover:bg-surface-muted min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-left text-sm transition-colors"
            >
              {item.keyword}
            </button>
            <button
              type="button"
              aria-label={`'${item.keyword}' 검색 기록 삭제`}
              onClick={() => remove(item.history_id)}
              disabled={isRemoving}
              className="text-ink-subtle hover:text-ink px-3 py-2 text-sm transition-colors disabled:opacity-50"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
