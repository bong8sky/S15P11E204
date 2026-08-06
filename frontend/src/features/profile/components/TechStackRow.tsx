import { useMemo } from 'react'
import { useUserGithub } from '../hooks'
// 등장 애니메이션(hw-tagin) 키프레임.
import '../profile.css'

/**
 * 기술 스택 줄 — GitHub 연동 데이터(`tech_stacks`)의 언어 비율을 프로필 상단에 그린다.
 *
 * 위치가 시안(`handoff/src/pages/ProfilePage.tsx`)과 같다: 한줄소개 **아래**, 업적 배지 **위**.
 * 시안은 그 자리에 `profile.tags`(사용자가 직접 설정하는 태그)를 뒀는데, 이 프로젝트엔 태그
 * 조회 API가 없어서(types.ts 주석 참고) 대신 GitHub 언어 비율이 그 자리를 채운다.
 * 그래서 pill 생김새는 시안 `.tag .tag-neutral` 규격을 따르고, 비율(%)만 우리 쪽 추가다.
 *
 * 시안 규격(handoff/src/styles/base.css의 .tag + ProfilePage 인라인 오버라이드):
 *   font-mono / 11px / padding 5px 12px / letter-spacing .04em / gap 6px
 *   border-radius calc(--radius-md × 0.75) = 7.5px  ← pill(999px)이 아니다
 *   배경은 --color-neutral-100 = 흰색인데, 시안은 회색 페이지 위에 흰 칩을 얹는 구조다.
 *   우리 프로필 카드는 이미 흰색이라 같은 대비를 내려면 한 톤 낮춰야 해서
 *   surface-muted를 쓴다(리터럴 #fff를 그대로 옮기면 칩이 안 보인다).
 *
 * 데이터는 useUserGithub 하나를 AchievementBadges·GithubSummary와 공유한다
 * (TanStack Query가 같은 키를 합쳐주므로 요청이 늘지 않는다).
 */
export default function TechStackRow({ userId }: { userId: number }) {
  const { data } = useUserGithub(userId)
  const reduce = useMemo(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    [],
  )

  // 미연동(404)이거나 언어 정보가 비어 있으면 아무것도 그리지 않는다 — 빈 상태 문구로
  // 없는 걸 강조하지 않는 게 이 화면의 규칙이다(GithubSummary와 동일).
  if (!data || data.tech_stacks.length === 0) return null

  return (
    <ul className="mt-0.5 flex list-none flex-wrap items-center gap-1.5 p-0">
      {data.tech_stacks.map((stack, i) => (
        <li
          key={stack.name}
          className="bg-surface-muted text-ink font-mono inline-flex items-center rounded-[7.5px] px-3 py-[5px] text-[11px] tracking-[0.04em]"
          // 시안은 인트로에서 95ms 간격으로 하나씩 들어온다.
          style={
            reduce
              ? undefined
              : { animation: `hw-tagin .5s cubic-bezier(.2,.85,.28,1) ${i * 95}ms both` }
          }
        >
          {stack.name}
          <span className="text-ink-subtle ml-1.5 tabular-nums">{stack.percentage}%</span>
        </li>
      ))}
    </ul>
  )
}
