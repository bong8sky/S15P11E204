import { levelOf } from '../contributions'
import type { GithubContributionDay } from '../types'

const CELL = 11
const GAP = 3
const STEP = CELL + GAP
const LEFT_LABEL_W = 24
const TOP_LABEL_H = 16

/** 레벨 0(활동 없음)~5(가장 활발)을 --color-success 위에 색 보간해 표현. 하드코딩 hex 없이 토큰만 경유. */
const LEVEL_FILLS = [
  'var(--color-surface-muted)',
  'color-mix(in srgb, var(--color-success) 24%, var(--color-surface-muted))',
  'color-mix(in srgb, var(--color-success) 44%, var(--color-surface-muted))',
  'color-mix(in srgb, var(--color-success) 64%, var(--color-surface-muted))',
  'color-mix(in srgb, var(--color-success) 84%, var(--color-surface-muted))',
  'var(--color-success)',
]

const MONTH_NAMES = [
  '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월',
]
const WEEKDAY_ROWS: Array<[number, string]> = [
  [1, '월'],
  [3, '수'],
  [5, '금'],
]

/**
 * GitHub 스타일 잔디 히트맵. 실제 백엔드 응답(from~to 전 구간, from은 항상 일요일)을
 * 그대로 7개씩 잘라 주(週) 컬럼으로 그린다 — handoff 시안처럼 고정 53주를 가정하지 않는다
 * (실제 구간은 365~371일로 가변이라 주 컬럼 수·월 라벨 위치를 매번 계산한다).
 */
export default function ContributionGrid({ days }: { days: GithubContributionDay[] }) {
  if (days.length === 0) return null

  // 첫 날짜가 일요일이 아닌 경우를 방어적으로 앞을 빈 칸으로 채워 정렬한다.
  const firstWeekday = new Date(days[0].date).getDay()
  const padded: Array<GithubContributionDay | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...days,
  ]

  const weeks: Array<Array<GithubContributionDay | null>> = []
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7))
  }

  const monthLabels: Array<{ x: number; label: string }> = []
  let prevMonth = -1
  weeks.forEach((week, weekIndex) => {
    const firstDay = week.find((d) => d !== null)
    if (!firstDay) return
    const month = new Date(firstDay.date).getMonth()
    if (month !== prevMonth) {
      monthLabels.push({ x: LEFT_LABEL_W + weekIndex * STEP, label: MONTH_NAMES[month] })
      prevMonth = month
    }
  })

  const width = LEFT_LABEL_W + weeks.length * STEP
  const height = TOP_LABEL_H + 7 * STEP

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="최근 1년 GitHub 커밋 활동"
      style={{ width: '100%', height: 'auto', overflow: 'visible' }}
    >
      {monthLabels.map(({ x, label }) => (
        <text
          key={`${label}-${x}`}
          x={x}
          y={10}
          className="fill-ink-subtle"
          fontSize={9}
        >
          {label}
        </text>
      ))}
      {WEEKDAY_ROWS.map(([row, label]) => (
        <text
          key={label}
          x={0}
          y={TOP_LABEL_H + row * STEP + CELL - 2}
          className="fill-ink-subtle"
          fontSize={9}
        >
          {label}
        </text>
      ))}
      {weeks.map((week, weekIndex) =>
        week.map((day, dayIndex) => {
          if (!day) return null
          return (
            <rect
              key={day.date}
              x={LEFT_LABEL_W + weekIndex * STEP}
              y={TOP_LABEL_H + dayIndex * STEP}
              width={CELL}
              height={CELL}
              rx={2}
              fill={LEVEL_FILLS[levelOf(day.count)]}
            >
              <title>{`${day.date} · ${day.count}커밋`}</title>
            </rect>
          )
        }),
      )}
    </svg>
  )
}
