import type { GithubContributionDay, UserGithubResponse } from './types'

export type AchievementTier = 'BRONZE' | 'SILVER' | 'GOLD'

// 단색 TIER_COLORS는 제거했다 — 텍스트 칩을 3D 타일로 바꾸면서 티어 표현이 그라디언트
// 6세트(AchievementBadges.tsx의 PAL)로 옮겨갔고, GitHub 커밋 배지는 API가 주는
// badge.color를 그대로 쓴다(GithubSummary.tsx). 남겨두면 소비처 없는 export가 된다.
export const TIER_LABELS: Record<AchievementTier, string> = {
  BRONZE: '브론즈',
  SILVER: '실버',
  GOLD: '골드',
}

/** 티어 서열 — 정렬 키로만 쓴다. 클수록 상위. */
const TIER_RANK: Record<AchievementTier, number> = { GOLD: 3, SILVER: 2, BRONZE: 1 }

export interface Achievement {
  axis: string
  tier: AchievementTier
  name: string
  /** achievement-icons.ts의 키 — 배지 타일 안에 그릴 SVG */
  icon: string
  /** 툴팁 본문 — 달성 내용을 문장으로 */
  detail: string
  /**
   * 툴팁 하단 라벨 — 시안은 "2026.05 획득"이었지만 업적을 프론트에서 통계로 계산하므로
   * 획득 시점을 알 수 없다. 대신 현재 수치와 기준을 보여준다.
   * TODO(api): 백엔드가 업적 획득 시각을 주면 시안대로 날짜 라벨로 바꾼다.
   */
  progress: string
}

/**
 * 여러 축의 결과를 한 줄로 합친다 — **티어 내림차순**(골드 → 실버 → 브론즈)이고
 * 축 종류는 정렬에 관여하지 않는다.
 *
 * 같은 티어끼리는 넘어온 순서(게시 → 받은 좋아요 → GitHub)가 유지된다.
 * Array.prototype.sort가 안정 정렬이라 비교 함수가 0을 돌려주면 원래 순서가 남는다.
 */
export function sortAchievements(achievements: Achievement[]): Achievement[] {
  return [...achievements].sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier])
}

/** 누적 수치형 축(게시·받은 좋아요)의 티어 정의 — 기준을 넘긴 티어를 **전부** 준다. */
interface CumulativeTier {
  tier: AchievementTier
  need: number
  name: string
  icon: string
}

function earnedCumulative(
  value: number,
  truncated: boolean,
  axis: string,
  unit: string,
  tiers: readonly CumulativeTier[],
  detailOf: (need: number) => string,
): Achievement[] {
  return tiers
    .filter((t) => value >= t.need)
    .map((t) => ({
      axis,
      tier: t.tier,
      name: t.name,
      icon: t.icon,
      detail: detailOf(t.need),
      progress: `${value}${unit}${truncated ? ' 이상' : ''} · ${TIER_LABELS[t.tier]} 기준 ${t.need}${unit}`,
    }))
}

const POST_TIERS = [
  { tier: 'BRONZE', need: 1, name: '첫 발자국', icon: 'send' },
  { tier: 'SILVER', need: 10, name: '꾸준한 기록', icon: 'book' },
  { tier: 'GOLD', need: 30, name: '기록 장인', icon: 'trophy' },
] as const satisfies readonly CumulativeTier[]

/**
 * 게시 축 — 작성한 게시글 수. 브론즈 1 / 실버 10 / 골드 30.
 * 누적형이라 골드를 달성했으면 실버·브론즈도 함께 보유한 것으로 본다.
 * count는 hooks.ts의 useAchievementStats가 페이지네이션을 직접 넘겨가며 센 값
 * (백엔드에 총 개수 필드가 없어 골드 기준까지만 세고 멈춘다 → truncated면 하한값).
 */
export function postAchievements(postCount: number, truncated: boolean): Achievement[] {
  return earnedCumulative(
    postCount,
    truncated,
    '게시',
    '편',
    POST_TIERS,
    (need) => `게시글 ${need}편을 작성했습니다.`,
  )
}

const LIKE_TIERS = [
  { tier: 'BRONZE', need: 10, name: '관심의 시작', icon: 'heart' },
  { tier: 'SILVER', need: 50, name: '인기 프로젝트', icon: 'flame' },
  { tier: 'GOLD', need: 200, name: '커뮤니티 등대', icon: 'star' },
] as const satisfies readonly CumulativeTier[]

/**
 * 받은 좋아요 축 — 내가 쓴 게시글 전체의 좋아요 합. 브론즈 10 / 실버 50 / 골드 200.
 * count는 hooks.ts가 게시글마다 상세 API를 추가로 불러 합산한 값(N+1, 비용 큼 — 팀 합의로 감수).
 */
export function likeAchievements(receivedLikes: number, truncated: boolean): Achievement[] {
  return earnedCumulative(
    receivedLikes,
    truncated,
    '받은 좋아요',
    '개',
    LIKE_TIERS,
    (need) => `게시글이 좋아요 ${need}개를 받았습니다.`,
  )
}

/** 날짜 오름차순 배열에서 count>0인 날의 최장 연속 구간 길이. */
function longestStreak(days: GithubContributionDay[]): number {
  let longest = 0
  let current = 0
  for (const day of days) {
    if (day.count > 0) {
      current += 1
      longest = Math.max(longest, current)
    } else {
      current = 0
    }
  }
  return longest
}

/**
 * GitHub 축 — 브론즈: 연동 완료. 실버: 30일 연속 커밋. 골드: 최근 1년 활동일수 100일 이상.
 *
 * 다른 두 축과 달리 **세 조건이 서로 독립**이다. 하나의 수치를 기준으로 나눈 게 아니라
 * 연동 여부 / 연속성 / 활동량이라는 다른 지표를 본다. 그래서 "활동은 120일인데 30일 연속은
 * 없다" 같은 조합이 실제로 가능하고, 그때는 골드와 브론즈만 보유한다.
 */
export function githubAchievements(
  data: UserGithubResponse | null | undefined,
): Achievement[] {
  if (!data) return []
  const streak = longestStreak(data.contributions)
  const earned: Achievement[] = [
    {
      axis: 'GitHub',
      tier: 'BRONZE',
      name: '잔디 심기',
      icon: 'check',
      detail: 'GitHub 계정을 연동했습니다.',
      progress: `연동 완료 · 활동 ${data.active_days}일`,
    },
  ]
  if (streak >= 30) {
    earned.push({
      axis: 'GitHub',
      tier: 'SILVER',
      name: '열정 커밋',
      icon: 'bolt',
      detail: '30일 연속으로 커밋했습니다.',
      progress: `최장 ${streak}일 연속 · 실버 기준 30일`,
    })
  }
  if (data.active_days >= 100) {
    earned.push({
      axis: 'GitHub',
      tier: 'GOLD',
      name: '오픈소스 기여자',
      icon: 'code',
      detail: '최근 1년 동안 100일 이상 활동했습니다.',
      progress: `활동 ${data.active_days}일 · 골드 기준 100일`,
    })
  }
  return earned
}
