import { useUserGithub } from '../hooks'
import ContributionGrid from './ContributionGrid'

/**
 * 프로필의 GitHub 연동 요약 — 커밋/활동일 통계 + 등급 배지 + 기술스택 비율 + 잔디 히트맵.
 * GitHub 미연동 계정(404 GITHUB_NOT_CONNECTED)이거나 로딩 중이면 그냥 아무것도 그리지
 * 않는다 — 게시글 그리드와 같은 이유로, 없는 걸 빈 상태 문구로 강조하지 않는다.
 */
export default function GithubSummary({ userId }: { userId: number }) {
  const { data } = useUserGithub(userId)

  if (!data) return null

  return (
    <div className="mt-4 flex flex-col gap-2">
      <p className="text-ink-muted flex items-center gap-2 text-xs">
        <span className="text-ink font-medium">
          총 {data.total_commits.toLocaleString()}커밋 · {data.active_days}일 활동
        </span>
        {data.badge && (
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white"
            style={{ backgroundColor: data.badge.color }}
          >
            {data.badge.label}
          </span>
        )}
      </p>

      {data.tech_stacks.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {data.tech_stacks.map((stack) => (
            <span
              key={stack.name}
              className="bg-surface-muted text-ink rounded-full px-2 py-0.5 text-xs"
            >
              {stack.name} {stack.percentage}%
            </span>
          ))}
        </div>
      )}

      {data.contributions.length > 0 && (
        <div className="mt-1 overflow-x-auto pb-1">
          <ContributionGrid days={data.contributions} />
        </div>
      )}
    </div>
  )
}
