import { useState } from 'react'
import { useUserGithub } from '../hooks'
import { tagFit } from '../row-fit'
// 등장 애니메이션(hw-tagin) 키프레임.
import '../profile.css'

/**
 * 기술 스택 줄 — 프로필 상단, 한줄소개 아래·업적 배지 위 (명세 2절의 고정 순서).
 *
 * 명세(`프로필-화면-명세.md`)는 이 자리에 `tags: string[]`(사용자 설정 태그)를 두는데,
 * 이 프로젝트엔 태그 조회 API가 없어서(types.ts 주석) GitHub 연동 데이터의 언어명이
 * 그 자리를 채운다. 칩은 시안과 동일하게 **언어명만** 그린다 — 응답의 percentage는
 * 받아두지만 표시하지 않는다(시안 태그에 비율 개념이 없다).
 *
 * 명세 2절 수치: 행 `gap 6 / max-width 520 / align-items center`,
 *   칩 `.tag.tag-neutral` + `font-mono 11px / padding 5px 12px / letter-spacing .04em / radius 999px`
 * radius는 handoff React 이식본의 .tag 클래스가 7.5px로 어긋나 있다 — 명세가 정본이라 pill.
 *
 * **폭(`rowW`)은 직접 재지 않고 페이지에서 받는다.** 배지 행과 같은 폭을 봐야 두 줄의
 * 오른쪽 끝이 맞기 때문이다(명세 4절, row-fit.ts 주석). 이 행을 감싼 max-w-520 박스가
 * 측정 대상이고 useProfileIntro가 ResizeObserver를 건다.
 *
 * 데이터는 useUserGithub 하나를 AchievementBadges·MeadowSection과 공유한다
 * (TanStack Query가 같은 키를 합쳐주므로 요청이 늘지 않는다).
 */
export default function TechStackRow({
  userId,
  rowW,
  reduce,
}: {
  userId: number
  /** 페이지가 실측한 태그 행 폭. 0이면 tagFit이 기본값(520)을 쓴다. */
  rowW: number
  reduce: boolean
}) {
  const { data } = useUserGithub(userId)
  // `+N`을 누르면 전체를 펼친다 (명세 3절 "전체 태그를 펼치는 핸들러").
  const [expanded, setExpanded] = useState(false)

  const stacks = data?.tech_stacks ?? []
  // 폭 근사는 화면에 실제로 그려지는 문자열 기준 — 시안 태그처럼 언어명만 그린다.
  const labels = stacks.map((s) => s.name)
  const { shown, more } = tagFit(labels, rowW)
  const visibleCount = expanded ? stacks.length : shown
  const hiddenCount = expanded ? 0 : more

  // 미연동(404)이거나 언어 정보가 비어 있으면 아무것도 그리지 않는다 — 빈 상태 문구로
  // 없는 걸 강조하지 않는 게 이 화면의 규칙이다(GithubSummary와 동일).
  // 감싼 박스에 `empty:mt-0`이 걸려 있어 이때 위쪽 여백도 같이 사라진다.
  if (!data || stacks.length === 0) return null

  // 명세 5.1: 태그 i번째는 170 + i×95 ms에 등장, `+N` 칩은 그 뒤를 잇는다.
  //
  // 시안은 이 딜레이를 페이지 인트로에 묶지만(마운트 = 데이터 도착), 우리는 태그가 API로
  // 늦게 올 수 있다. 그래서 인트로 플래그가 아니라 **이 행이 처음 그려지는 순간**을 기준으로
  // 잡는다 — 데이터가 빠르면 시안과 같은 시각에, 늦으면 도착 직후에 같은 리듬으로 흐른다.
  const delayOf = (i: number) => 170 + i * 95
  const chipBase =
    'font-mono inline-flex items-center rounded-full px-3 py-[5px] text-[11px] tracking-[0.04em]'

  return (
    <ul className="flex list-none flex-wrap items-center gap-1.5 p-0">
      {stacks.slice(0, visibleCount).map((stack, i) => (
        <li
          key={stack.name}
          // 명세 .tag-neutral = 배경 neutral-100 / 글자 neutral-800.
          // 라이트 기준 neutral-100은 흰색이고 페이지 배경이 #f6f6f8 회색이라(우리 body도
          // 같은 값이다) "회색 위 흰 칩"이 된다. bg-surface가 그 흰색이다.
          className={`bg-surface text-ink ${chipBase}`}
          style={
            reduce
              ? undefined
              : { animation: `hw-tagin .5s cubic-bezier(.2,.85,.28,1) ${delayOf(i)}ms both` }
          }
        >
          {stack.name}
        </li>
      ))}

      {hiddenCount > 0 && (
        <li className="inline-flex">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`기술 스택 ${hiddenCount}개 더 보기`}
            // 명세 2절 `+N` 칩: 같은 메트릭 + dashed 테두리(text 26%) · 투명 배경 · 글자 55%,
            // hover에 accent 테두리 + accent-700(우리 토큰은 brand-strong).
            className={`${chipBase} border-ink/25 text-ink/55 hover:border-brand hover:text-brand-strong cursor-pointer border border-dashed bg-transparent transition-colors`}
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
