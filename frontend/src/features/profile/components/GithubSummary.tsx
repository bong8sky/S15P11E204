import { lazy, Suspense } from 'react'
import { useUserGithub } from '../hooks'

const MeadowSection = lazy(() => import('./MeadowSection'))

/**
 * 프로필의 GitHub 연동 요약 — 제목만 여기서, "성장 초원"(캔버스 + 잔디 토글,
 * handoff meadow/* 이식)은 아래 MeadowSection이 담당한다. field-defs.ts가
 * 219KB라 번들에 안 얹히게 lazy import로 코드 스플리팅한다.
 *
 * 기술스택은 여기 있다가 TechStackRow로 떨어져 나가 **업적 배지 위로 올라갔다** —
 * 시안(handoff ProfilePage)이 그 자리에 태그 줄을 두기 때문이다. 데이터 출처는 그대로
 * 이 컴포넌트와 같은 useUserGithub다.
 *
 * 응답의 badge(커밋 등급 "골드/실버/브론즈")도 일부러 안 그린다 — 업적 배지 타일이
 * GitHub 축을 이미 티어까지 표현해서 같은 정보가 두 번 나온다. 필드는 계약대로 유지.
 *
 * GitHub 미연동 계정(404 GITHUB_NOT_CONNECTED)이거나 로딩 중이면 그냥 아무것도 그리지
 * 않는다 — 게시글 그리드와 같은 이유로, 없는 걸 빈 상태 문구로 강조하지 않는다.
 */
export default function GithubSummary({ userId }: { userId: number }) {
  const { data } = useUserGithub(userId)

  if (!data) return null

  return (
    <section className="mt-2 flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-ink text-[15px] font-bold tracking-tight">GitHub 활동</h2>
        <span className="text-ink-subtle font-mono text-[10px] tracking-[0.14em] uppercase">
          Last 12 Months
        </span>
      </div>

      {data.contributions.length > 0 && (
        <div className="border-line bg-surface rounded-lg border p-3">
          <Suspense
            fallback={<div className="text-ink-subtle py-6 text-center text-xs">초원을 준비하는 중...</div>}
          >
            <MeadowSection userId={userId} githubData={data} />
          </Suspense>
        </div>
      )}
    </section>
  )
}
