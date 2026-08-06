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

/** 값이 임계값 배열([브론즈, 실버, 골드])의 어느 티어를 만족하는지 — 못 만족하면 null. */
function tierOf(value: number, thresholds: [number, number, number]): AchievementTier | null {
  if (value >= thresholds[2]) return 'GOLD'
  if (value >= thresholds[1]) return 'SILVER'
  if (value >= thresholds[0]) return 'BRONZE'
  return null
}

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
 * 게시 축 — 작성한 게시글 수. 브론즈 1 / 실버 10 / 골드 30.
 * count는 hooks.ts의 useAchievementStats가 페이지네이션을 직접 넘겨가며 센 값
 * (백엔드에 총 개수 필드가 없어 골드 기준까지만 세고 멈춘다 → truncated면 하한값).
 */
export function postAchievement(postCount: number, truncated: boolean): Achievement | null {
  const tier = tierOf(postCount, [1, 10, 30])
  if (!tier) return null
  const name = { BRONZE: '첫 발자국', SILVER: '꾸준한 기록', GOLD: '기록 장인' }[tier]
  const icon = { BRONZE: 'send', SILVER: 'book', GOLD: 'trophy' }[tier]
  const need = { BRONZE: 1, SILVER: 10, GOLD: 30 }[tier]
  return {
    axis: '게시',
    tier,
    name,
    icon,
    detail: `게시글 ${need}편을 작성했습니다.`,
    progress: `${postCount}편${truncated ? ' 이상' : ''} · ${TIER_LABELS[tier]} 기준 ${need}편`,
  }
}

/**
 * 받은 좋아요 축 — 내가 쓴 게시글 전체의 좋아요 합. 브론즈 10 / 실버 50 / 골드 200.
 * count는 hooks.ts가 게시글마다 상세 API를 추가로 불러 합산한 값(N+1, 비용 큼 — 팀 합의로 감수).
 */
export function likeAchievement(receivedLikes: number, truncated: boolean): Achievement | null {
  const tier = tierOf(receivedLikes, [10, 50, 200])
  if (!tier) return null
  const name = { BRONZE: '관심의 시작', SILVER: '인기 프로젝트', GOLD: '커뮤니티 등대' }[tier]
  const icon = { BRONZE: 'heart', SILVER: 'flame', GOLD: 'star' }[tier]
  const need = { BRONZE: 10, SILVER: 50, GOLD: 200 }[tier]
  return {
    axis: '받은 좋아요',
    tier,
    name,
    icon,
    detail: `게시글이 좋아요 ${need}개를 받았습니다.`,
    progress: `${receivedLikes}개${truncated ? ' 이상' : ''} · ${TIER_LABELS[tier]} 기준 ${need}개`,
  }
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
 * (실버만 "연속"이 조건이라 activeDays가 아니라 contributions 배열에서 직접 스트릭을 센다.)
 */
export function githubAchievement(data: UserGithubResponse | null | undefined): Achievement | null {
  if (!data) return null
  const streak = longestStreak(data.contributions)
  const tier: AchievementTier =
    data.active_days >= 100
      ? 'GOLD'
      : streak >= 30
        ? 'SILVER'
        : 'BRONZE' // 연동돼 있다는 것 자체(data가 null이 아님)로 브론즈는 항상 만족
  const name = { BRONZE: '잔디 심기', SILVER: '열정 커밋', GOLD: '오픈소스 기여자' }[tier]
  const icon = { BRONZE: 'check', SILVER: 'bolt', GOLD: 'code' }[tier]
  const detail = {
    BRONZE: 'GitHub 계정을 연동했습니다.',
    SILVER: '30일 연속으로 커밋했습니다.',
    GOLD: '최근 1년 동안 100일 이상 활동했습니다.',
  }[tier]
  const progress = {
    BRONZE: `연동 완료 · 활동 ${data.active_days}일`,
    SILVER: `최장 ${streak}일 연속 · 실버 기준 30일`,
    GOLD: `활동 ${data.active_days}일 · 골드 기준 100일`,
  }[tier]
  return { axis: 'GitHub', tier, name, icon, detail, progress }
}
