import { levelOf } from '../contributions'
import type { GithubContributionDay } from '../types'

const CELL = 20
const GAP = 5
const STEP = CELL + GAP
const LEFT_LABEL_W = 30
const TOP_LABEL_H = 18

/**
 * 레벨 1~5(활동 있음) 색상 — handoff 시안의 초원(연두→진초록→주황) 웜 톤을
 * 이 프로젝트의 토큰(--color-success/--color-brand)으로 재현. 하드코딩 hex 없음.
 * 레벨 0(활동 없음)은 색 대신 "빈 흙" 점 하나만 찍는다(꽃을 그리지 않음).
 */
const LEVEL_COLORS = [
  '', // 0 — 안 씀 (플레이스홀더 자리 유지용)
  'color-mix(in srgb, var(--color-success) 55%, var(--color-surface-muted))',
  'color-mix(in srgb, var(--color-success) 75%, var(--color-surface-muted))',
  'var(--color-success)',
  'color-mix(in srgb, var(--color-brand) 55%, var(--color-success))',
  'var(--color-brand)',
]
/** 레벨이 높을수록 큰 꽃 — 심볼 자체는 고정, <use>에 scale만 건다. */
const LEVEL_SCALE = [0, 0.52, 0.68, 0.84, 1, 1.2]

const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]
const WEEKDAY_ROWS: Array<[number, string]> = [
  [1, 'MON'],
  [3, 'WED'],
  [5, 'FRI'],
]

/** 5장 꽃잎 + 중심. currentColor로 그려서 <use>에서 색을 입힌다(심볼 하나 재사용). */
function FlowerSymbol() {
  const petals = [0, 72, 144, 216, 288]
  return (
    <symbol id="hw-contrib-flower" viewBox="-8 -8 16 16">
      {petals.map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-3.2}
          rx={2.5}
          ry={4}
          fill="currentColor"
          opacity={0.94}
          transform={`rotate(${deg})`}
        />
      ))}
      <circle cx={0} cy={0} r={1.7} fill="currentColor" />
    </symbol>
  )
}

/**
 * GitHub 잔디 히트맵을 handoff 시안의 "초원" 컨셉을 살려 꽃밭으로 표현 — 커밋이 많은
 * 날일수록 더 크고 진한 꽃이 핀다. handoff의 canvas 절차적 생성 엔진(meadow/engine.ts,
 * ~1660줄, 식물 종·조명·아틀라스 베이크까지 하는 제너레이티브 아트)은 이번 스코프엔
 * 너무 커서 포트하지 않고, 대신 꽃 심볼 1개를 커밋 레벨에 따라 크기·색만 바꿔 정적
 * SVG로 반복 배치했다 — "꽃 형태" 요청을 합리적인 분량으로 반영한 것.
 *
 * handoff는 고정 53주(371일) 창을 가정하지만 실제 백엔드 응답(contributions)은
 * from(항상 일요일)~to(오늘)라 365~371일로 매번 길이가 다르다 — 주 컬럼 수·월 라벨
 * 위치는 매번 데이터에서 직접 계산한다.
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
      monthLabels.push({ x: LEFT_LABEL_W + weekIndex * STEP, label: MONTHS[month] })
      prevMonth = month
    }
  })

  const width = LEFT_LABEL_W + weeks.length * STEP
  const height = TOP_LABEL_H + 7 * STEP

  return (
    // width/height를 고정 px로 그린다(반응형 100%로 줄이면 52주치 칸이 좁은 프로필
    // 폭 안에 눌려 들어가 칸당 10px 남짓이 되고, 그 안의 꽃잎 5장은 그냥 뭉개진 점으로
    // 보인다). 대신 부모(GithubSummary.tsx)의 overflow-x-auto로 가로 스크롤한다.
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label="최근 1년 GitHub 커밋 활동을 꽃밭으로 표현"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <FlowerSymbol />
      </defs>

      {monthLabels.map(({ x, label }) => (
        <text
          key={`${label}-${x}`}
          x={x}
          y={12}
          fontSize={10}
          letterSpacing="0.06em"
          className="fill-ink-subtle font-mono"
        >
          {label}
        </text>
      ))}
      {WEEKDAY_ROWS.map(([row, label]) => (
        <text
          key={label}
          x={0}
          y={TOP_LABEL_H + row * STEP + CELL - 3}
          fontSize={9}
          letterSpacing="0.04em"
          className="fill-ink-subtle font-mono"
        >
          {label}
        </text>
      ))}

      {weeks.map((week, weekIndex) =>
        week.map((day, dayIndex) => {
          if (!day) return null
          const level = levelOf(day.count)
          const cx = LEFT_LABEL_W + weekIndex * STEP + CELL / 2
          const cy = TOP_LABEL_H + dayIndex * STEP + CELL / 2
          if (level === 0) {
            return (
              <circle key={day.date} cx={cx} cy={cy} r={2} className="fill-surface-muted">
                <title>{`${day.date} · 0커밋`}</title>
              </circle>
            )
          }
          const scale = LEVEL_SCALE[level]
          return (
            <use
              key={day.date}
              href="#hw-contrib-flower"
              x={-8}
              y={-8}
              width={16}
              height={16}
              transform={`translate(${cx} ${cy}) scale(${scale})`}
              style={{ color: LEVEL_COLORS[level] }}
            >
              <title>{`${day.date} · ${day.count}커밋`}</title>
            </use>
          )
        }),
      )}
    </svg>
  )
}
