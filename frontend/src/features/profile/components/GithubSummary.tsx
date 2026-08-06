import { useUserGithub } from '../hooks'
import ContributionGrid from './ContributionGrid'

/**
 * 프로필의 GitHub 연동 요약 — handoff 시안(ProfilePage의 "깃허브 활동" 섹션)의 헤더
 * 구성(제목 + "LAST 12 MONTHS" + 모노스페이스 메타 정보)과 잔디 톤을 참고해 이식했다.
 * 시안의 "초원"(canvas 절차적 생성 애니메이션)은 이번 스코프에서 제외하고 "잔디" 히트맵만 이식.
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
        <span className="text-brand font-mono ml-auto text-[10.5px] tracking-wide tabular-nums">
          {data.total_commits.toLocaleString()} COMMITS · {data.active_days} ACTIVE DAYS
        </span>
      </div>

      {(data.badge || data.tech_stacks.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {data.badge && (
            <span
              className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                color: data.badge.color,
                borderColor: data.badge.color,
                backgroundColor: `color-mix(in srgb, ${data.badge.color} 14%, transparent)`,
              }}
            >
              {data.badge.label}
            </span>
          )}
          {data.tech_stacks.map((stack) => (
            <span
              key={stack.name}
              className="bg-surface-muted text-ink-muted rounded-full px-2 py-0.5 text-[11px]"
            >
              {stack.name}{' '}
              <span className="text-ink-subtle font-mono tabular-nums">
                {stack.percentage}%
              </span>
            </span>
          ))}
        </div>
      )}

      {data.contributions.length > 0 && (
        <div className="border-line bg-surface overflow-x-auto rounded-lg border p-3">
          <ContributionGrid days={data.contributions} />
        </div>
      )}
    </section>
  )
}
