import { useEffect, useMemo, useRef, useState } from 'react'
import { useUserGithub } from '../hooks'
// 등장 애니메이션(hw-tagin) 키프레임.
import '../profile.css'

/**
 * 기술 스택 줄 — 프로필 상단, 한줄소개 아래·업적 배지 위 (명세 2절의 고정 순서).
 *
 * 명세(`프로필-화면-명세.md`)는 이 자리에 `tags: string[]`(사용자 설정 태그)를 두는데,
 * 이 프로젝트엔 태그 조회 API가 없어서(types.ts 주석) GitHub 연동 데이터의 언어 비율이
 * 그 자리를 채운다. 칩 생김새와 줄 맞춤 규칙은 명세를 그대로 따르고, 비율(%)만 우리 추가다.
 *
 * 명세 2절 수치: 행 `gap 6 / max-width 520 / align-items center`,
 *   칩 `font-mono 11px / padding 5px 12px / letter-spacing .04em / radius 999px`
 * (radius는 handoff React 이식본의 .tag 클래스가 7.5px로 어긋나 있다 — 명세가 정본이라 pill.)
 *
 * 데이터는 useUserGithub 하나를 AchievementBadges·GithubSummary와 공유한다
 * (TanStack Query가 같은 키를 합쳐주므로 요청이 늘지 않는다).
 */

const GAP = 6
/** `+N` 칩의 예상 폭 (명세 3절) */
const MORE = 46
/** 폭을 아직 못 재면 명세가 정한 기본값을 쓴다 — 첫 페인트에서 칩이 튀지 않게. */
const FALLBACK_W = 520

/** 칩 폭 근사 — 패딩 24 + JetBrains Mono 11px 기준 글자당 7px (명세 3절 `tw()`) */
function chipWidth(label: string) {
  return 24 + label.length * 7
}

/**
 * 앞에서 `count`개를 넣었을 때 2줄 안에 들어가는가 (명세 3절 `fits()` 그대로).
 * `withChip`이면 끝에 `+N` 칩 자리까지 확보해야 한다.
 */
function fits(labels: string[], count: number, withChip: boolean, W: number) {
  let row = 0
  let w = 0
  for (let i = 0; i < count; i++) {
    const cw = chipWidth(labels[i])
    const nw = w ? w + GAP + cw : cw
    if (nw > W) {
      row += 1
      if (row > 1) return false // 3줄째 → 실패
      w = cw
      if (w > W) return false // 칩 하나가 한 줄보다 넓다
    } else {
      w = nw
    }
  }
  if (withChip) {
    const nw = w ? w + GAP + MORE : MORE
    if (nw > W && row >= 1) return false
  }
  return true
}

/** 몇 개까지 보여주고 몇 개를 `+N`으로 접을지 (명세 3절 결정 로직) */
function tagFit(labels: string[], W: number) {
  if (fits(labels, labels.length, false, W)) return { shown: labels.length, more: 0 }
  let n = labels.length
  while (n > 0 && !fits(labels, n, true, W)) n -= 1
  return { shown: n, more: labels.length - n }
}

export default function TechStackRow({ userId }: { userId: number }) {
  const { data } = useUserGithub(userId)
  const rowRef = useRef<HTMLUListElement>(null)
  const [rowW, setRowW] = useState(0)
  // `+N`을 누르면 전체를 펼친다 (명세 3절 "전체 태그를 펼치는 핸들러").
  const [expanded, setExpanded] = useState(false)
  const reduce = useMemo(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    [],
  )

  // 행 실측 — 2px 이하 변화는 무시해야 리사이즈 루프에 빠지지 않는다 (명세 3절).
  useEffect(() => {
    const el = rowRef.current
    if (!el) return
    const read = () => {
      const w = Math.round(el.clientWidth)
      setRowW((prev) => (w > 0 && Math.abs(w - prev) > 2 ? w : prev))
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const stacks = data?.tech_stacks ?? []
  // 폭 근사는 화면에 실제로 그려지는 문자열 기준이어야 한다(비율까지 포함).
  const labels = stacks.map((s) => `${s.name} ${s.percentage}%`)
  const { shown, more } = tagFit(labels, rowW || FALLBACK_W)
  const visibleCount = expanded ? stacks.length : shown
  const hiddenCount = expanded ? 0 : more

  // 미연동(404)이거나 언어 정보가 비어 있으면 아무것도 그리지 않는다 — 빈 상태 문구로
  // 없는 걸 강조하지 않는 게 이 화면의 규칙이다(GithubSummary와 동일).
  // ⚠️ ref/ResizeObserver 훅보다 뒤에 둬야 훅 순서가 어긋나지 않는다.
  if (!data || stacks.length === 0) return null

  // 명세 5.1: 태그 i번째는 170 + i×95 ms에 등장, `+N` 칩은 그 뒤를 잇는다.
  const delayOf = (i: number) => 170 + i * 95
  const chipBase =
    'font-mono inline-flex items-center rounded-full px-3 py-[5px] text-[11px] tracking-[0.04em]'

  return (
    <ul
      ref={rowRef}
      className="mt-2 flex max-w-[520px] list-none flex-wrap items-center gap-1.5 p-0"
    >
      {stacks.slice(0, visibleCount).map((stack, i) => (
        <li
          key={stack.name}
          // 명세 .tag-neutral은 neutral-100(흰색) 바탕인데, 우리 프로필 카드가 이미 흰색이라
          // 같은 대비를 내려면 한 톤 낮춰야 한다(리터럴 #fff면 칩이 안 보인다).
          className={`bg-surface-muted text-ink ${chipBase}`}
          style={
            reduce
              ? undefined
              : { animation: `hw-tagin .5s cubic-bezier(.2,.85,.28,1) ${delayOf(i)}ms both` }
          }
        >
          {stack.name}
          <span className="text-ink-subtle ml-1.5 tabular-nums">{stack.percentage}%</span>
        </li>
      ))}

      {hiddenCount > 0 && (
        <li className="inline-flex">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`기술 스택 ${hiddenCount}개 더 보기`}
            // 명세 2절 `+N` 칩: dashed 테두리 + 투명 배경, hover에 accent로 전환.
            className={`${chipBase} border-ink/25 text-ink-subtle hover:border-brand hover:text-brand-strong cursor-pointer border border-dashed bg-transparent transition-colors`}
            style={
              reduce
                ? undefined
                : {
                    animation: `hw-tagin .5s cubic-bezier(.2,.85,.28,1) ${delayOf(visibleCount)}ms both`,
                  }
            }
          >
            +{hiddenCount}
          </button>
        </li>
      )}
    </ul>
  )
}
