import { useUserGithub } from '../hooks'

const LEVEL_COLORS = ['#e5e7eb', '#bbf7d0', '#4ade80', '#16a34a', '#166534']

function levelOf(count: number): number {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 8) return 3
  return 4
}

/**
 * 프로필의 기술스택 비율 + 개발자 유형·활동 요약 + GitHub 잔디(컨트리뷰션) 그래프.
 * GitHub 미연동 계정(404 GITHUB_NOT_CONNECTED, 9003 등)이거나 로딩 중이면 그냥
 * 아무것도 그리지 않는다 — 게시글 그리드와 같은 이유로, 없는 걸 빈 상태 문구로
 * 강조하지 않는다.
 */
export default function GithubSummary({ userId }: { userId: number }) {
  const { data } = useUserGithub(userId)

  if (!data) return null

  const weeks: (typeof data.contributions)[] = []
  for (let i = 0; i < data.contributions.length; i += 7) {
    weeks.push(data.contributions.slice(i, i + 7))
  }

  return (
    <div className="mt-4 flex flex-col gap-2">
      <p className="text-ink-muted text-xs">
        <span className="text-ink font-medium">{data.developerType}</span> ·{' '}
        {data.activitySummary}
      </p>

      {data.techStacks.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {data.techStacks.map((stack) => (
            <span
              key={stack.name}
              className="bg-surface-muted text-ink rounded-full px-2 py-0.5 text-xs"
            >
              {stack.name} {stack.percentage}%
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-0.5 overflow-x-auto pb-1">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="flex flex-col gap-0.5">
            {week.map((day) => (
              <div
                key={day.date}
                title={`${day.date} · ${day.count}회`}
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: LEVEL_COLORS[levelOf(day.count)] }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
