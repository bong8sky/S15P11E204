import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import RecentSearchList from './RecentSearchList'

/**
 * 검색 바 + 최근 검색어 드롭다운 — 홈 상단과 /search 페이지가 같이 쓴다.
 *
 * 검색 실행(버튼/Enter/최근 검색어 선택)은 항상 /search URL로의 내비게이션이다 —
 * "실행된 검색"의 단일 소스가 URL이므로 어디서 검색하든 같은 경로를 탄다.
 * 최근 검색어는 본문이 아니라 검색창 아래 오버레이로 뜬다 (2026-08-02 UX 변경,
 * 네이버식). 연관검색어(자동완성)는 API가 명세에 없어 미구현 — 백엔드 논의 대상.
 */
export default function SearchBar({
  autoFocus = false,
  showClose = false,
}: {
  autoFocus?: boolean
  /** /search 페이지에서만 켠다 — X 버튼이 홈으로 복귀시킨다. */
  showClose?: boolean
}) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const urlKeyword = (searchParams.get('keyword') ?? '').trim()
  const rawType = searchParams.get('type')

  const [input, setInput] = useState(urlKeyword)
  const [open, setOpen] = useState(false)
  const [showMinLengthHint, setShowMinLengthHint] = useState(false)
  // autoFocus로 인한 최초 포커스에는 드롭다운을 열지 않는다 — 검색 직후 결과 페이지에
  // 도착하자마자 드롭다운이 결과를 가리는 것을 막는다. 사용자가 클릭하면 그때 연다.
  const skipFirstFocusRef = useRef(autoFocus)

  // 뒤로가기/앞으로가기로 실행된 검색어가 바뀌면 입력창도 맞춘다.
  useEffect(() => {
    setInput(urlKeyword)
  }, [urlKeyword])

  const goSearch = (keyword: string, type: string | null) => {
    setOpen(false)
    setShowMinLengthHint(false)
    const params = new URLSearchParams()
    params.set('keyword', keyword)
    if (type && type !== 'ALL') params.set('type', type) // 기본값은 URL을 깨끗하게 생략
    navigate(`/search?${params.toString()}`)
  }

  const submit = () => {
    const next = input.trim()
    if (next.length < 2) {
      setShowMinLengthHint(true)
      return
    }
    if (next === urlKeyword) {
      setOpen(false) // 같은 검색어 재제출 — 히스토리만 쌓이므로 무시
      return
    }
    goSearch(next, rawType)
  }

  return (
    <div className="mx-auto max-w-xl px-4 pt-6">
      {/* 드롭다운 기준점. onBlur는 포커스가 컨테이너 밖으로 나갈 때만 닫는다 —
          드롭다운 안의 버튼 클릭은 relatedTarget이 내부라 닫히지 않는다. */}
      <div
        className="relative"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setOpen(false)
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div className="border-line bg-surface focus-within:border-brand flex items-center gap-2 rounded-xl border px-4 py-2.5 transition-colors">
            <input
              type="search"
              value={input}
              onChange={(e) => {
                setInput(e.target.value)
                setShowMinLengthHint(false)
              }}
              onFocus={() => {
                if (skipFirstFocusRef.current) {
                  skipFirstFocusRef.current = false
                  return
                }
                setOpen(true)
              }}
              onClick={() => setOpen(true)}
              onKeyDown={(e) => {
                // 한글 조합을 확정하는 Enter가 제출로 번지지 않게.
                // keyCode 229는 폐기된 속성이지만 의도적으로 유지 — Safari는 조합 확정
                // Enter를 compositionend 이후에 쏴서 isComposing이 false라 이것만으로
                // 잡아야 한다 (Chrome은 isComposing으로 충분).
                if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) {
                  e.preventDefault()
                }
              }}
              placeholder="게시물·사용자·기술스택 검색"
              aria-label="검색어"
              autoFocus={autoFocus}
              // 브라우저 기본 지우기(X)는 숨긴다 — 닫기 X와 역할이 겹쳐 혼란스럽다.
              className="text-ink placeholder:text-ink-subtle min-w-0 flex-1 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {showClose && (
              <button
                type="button"
                aria-label="검색 닫기"
                onClick={() => navigate('/')}
                className="text-ink-subtle hover:text-ink shrink-0 text-sm transition-colors"
              >
                ✕
              </button>
            )}
            <button
              type="submit"
              className="text-brand hover:text-brand-hover shrink-0 text-sm font-medium transition-colors"
            >
              검색
            </button>
          </div>
        </form>

        {open && (
          // onMouseDown preventDefault: 클릭해도 input이 blur되지 않게 — Safari는 버튼
          // 클릭 시 포커스를 주지 않아 relatedTarget이 null이 되고, blur 닫힘이 클릭보다
          // 먼저 실행돼 항목 클릭이 증발한다. 포커스를 안 뺏으면 닫힘 판정 자체가 없다.
          <div
            onMouseDown={(e) => e.preventDefault()}
            className="border-line bg-surface absolute inset-x-0 top-full z-20 mt-2 rounded-xl border p-2 shadow-lg"
          >
            <RecentSearchList
              onSelect={(recent) => goSearch(recent.keyword, recent.search_type)}
            />
          </div>
        )}
      </div>

      {showMinLengthHint && (
        <p className="text-danger mt-2 px-1 text-sm">두 글자 이상 입력해주세요.</p>
      )}
    </div>
  )
}
