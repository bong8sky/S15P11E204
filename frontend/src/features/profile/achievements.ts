import type { GithubContributionDay, UserGithubResponse } from './types'

export type AchievementTier = 'BRONZE' | 'SILVER' | 'GOLD'

/**
 * 티어 색상 — 축과 무관하게 티어로 고정(팀 합의). GitHub 커밋 배지(be-github
 * CommitBadge.java)와 동일한 값을 그대로 재사용해 프로필 안에서 색이 갈라지지 않게 했다.
 */
export const TIER_COLORS: Record<AchievementTier, string> = {
  BRONZE: '#CD7F32',
  SILVER: '#C0C0C0',
  GOLD: '#FFD700',
}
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
  description: string
}

/**
 * 게시 축 — 작성한 게시글 수. 브론즈 1 / 실버 10 / 골드 30.
 * count는 hooks.ts의 useAchievementStats가 페이지네이션을 직접 넘겨가며 센 값
 * (백엔드에 총 개수 필드가 없어 골드 기준까지만 세고 멈춘다).
 */
export function postAchievement(postCount: number): Achievement | null {
  const tier = tierOf(postCount, [1, 10, 30])
  if (!tier) return null
  const name = { BRONZE: '첫 발자국', SILVER: '꾸준한 기록', GOLD: '기록 장인' }[tier]
  const description = { BRONZE: '1편', SILVER: '10편', GOLD: '30편' }[tier]
  return { axis: '게시', tier, name, description }
}

/**
 * 받은 좋아요 축 — 내가 쓴 게시글 전체의 좋아요 합. 브론즈 10 / 실버 50 / 골드 200.
 * count는 hooks.ts가 게시글마다 상세 API를 추가로 불러 합산한 값(N+1, 비용 큼 — 팀 합의로 감수).
 */
export function likeAchievement(receivedLikes: number): Achievement | null {
  const tier = tierOf(receivedLikes, [10, 50, 200])
  if (!tier) return null
  const name = { BRONZE: '관심의 시작', SILVER: '인기 프로젝트', GOLD: '커뮤니티 등대' }[tier]
  const description = { BRONZE: '10', SILVER: '50', GOLD: '200' }[tier]
  return { axis: '받은 좋아요', tier, name, description }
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
  const tier: AchievementTier | null =
    data.active_days >= 100
      ? 'GOLD'
      : longestStreak(data.contributions) >= 30
        ? 'SILVER'
        : 'BRONZE' // 연동돼 있다는 것 자체(data가 null이 아님)로 브론즈는 항상 만족
  if (!tier) return null
  const name = { BRONZE: '잔디 심기', SILVER: '열정 커밋', GOLD: '오픈소스 기여자' }[tier]
  const description = { BRONZE: '연동 완료', SILVER: '30일 연속', GOLD: '100일' }[tier]
  return { axis: 'GitHub', tier, name, description }
}
