import type { BadgeResponse } from './types'

/**
 * 업적 배지 — 서버 응답(BadgeResponse)을 화면이 쓰는 모양으로 옮긴다.
 *
 * 예전엔 이 파일이 배지를 **직접 계산했다**. 게시글 목록을 페이지네이션하며 상세 API로
 * 좋아요를 합산하고(N+1), 비용 때문에 골드 기준까지만 세고 멈춰 수치가 하한값이었다
 * ("30편 이상"). 백엔드에 조회 API가 생기면서(GET /api/users/{id}/badges) 그 계산이
 * 전부 서버로 갔고, 여기 남은 일은 표시용 문구·아이콘을 붙이는 것뿐이다.
 *
 * 서버는 **축별 최고 등급 하나씩**만 내려준다(최대 4개). 예전처럼 같은 축의 하위 티어를
 * 함께 보여주지 않는다 — 골드를 딴 사람에게 브론즈를 같이 띄우던 게 오히려 산만했다.
 */

export type AchievementTier = 'BRONZE' | 'SILVER' | 'GOLD'

export const TIER_LABELS: Record<AchievementTier, string> = {
  BRONZE: '브론즈',
  SILVER: '실버',
  GOLD: '골드',
}

/** 티어 서열 — 정렬 키로만 쓴다. 클수록 상위. */
const TIER_RANK: Record<AchievementTier, number> = { GOLD: 3, SILVER: 2, BRONZE: 1 }

export interface Achievement {
  /** 축 표시명("게시", "받은 좋아요" …) — 서버의 axis_label을 그대로 쓴다. */
  axis: string
  tier: AchievementTier
  name: string
  /** achievement-icons.ts의 키 — 배지 타일 안에 그릴 SVG */
  icon: string
  /** 툴팁 본문 — 달성 내용을 문장으로 */
  detail: string
  /** 툴팁 하단 라벨 — 현재 수치와 기준 */
  progress: string
}

/**
 * BadgeCode(서버 enum 이름) → 아이콘 키.
 *
 * **label이 아니라 code로 매핑한다.** 표시명은 기획에 따라 바뀔 수 있고, 백엔드가 code를
 * 따로 내려주는 이유가 바로 그것이다(BadgeResponse 주석). 새 코드가 생기면 여기에만 추가하면
 * 되고, 빠뜨려도 아래 축 기본값으로 떨어져 화면이 깨지지는 않는다.
 */
const ICON_BY_CODE: Record<string, string> = {
  POST_BRONZE: 'send',
  POST_SILVER: 'book',
  POST_GOLD: 'trophy',
  LIKE_BRONZE: 'heart',
  LIKE_SILVER: 'flame',
  LIKE_GOLD: 'star',
  COMMENT_BRONZE: 'msg',
  COMMENT_SILVER: 'bolt',
  COMMENT_GOLD: 'shield',
  GITHUB_BRONZE: 'check',
  GITHUB_SILVER: 'target',
  GITHUB_GOLD: 'code',
}

/** code를 모를 때의 축별 폴백 — 서버에 배지가 추가돼도 빈 타일이 되지 않게. */
const FALLBACK_ICON_BY_AXIS: Record<BadgeResponse['axis'], string> = {
  POST: 'send',
  LIKE: 'heart',
  COMMENT: 'msg',
  GITHUB: 'code',
}

/** 축별 수치 단위와 툴팁 문장. threshold를 넣어 "무엇을 달성했는지"를 적는다. */
const AXIS_COPY: Record<BadgeResponse['axis'], { unit: string; detail: (n: number) => string }> = {
  POST: { unit: '편', detail: (n) => `게시글 ${n}편을 작성했습니다.` },
  LIKE: { unit: '개', detail: (n) => `게시글이 좋아요 ${n}개를 받았습니다.` },
  COMMENT: { unit: '개', detail: (n) => `댓글 ${n}개를 남겼습니다.` },
  GITHUB: { unit: '일', detail: (n) => `최근 1년 동안 ${n}일 활동했습니다.` },
}

/** 서버가 모르는 축이 와도 화면이 죽지 않게 하는 기본값. */
const DEFAULT_COPY = { unit: '', detail: (n: number) => `기준 ${n}을 달성했습니다.` }

export function toAchievement(badge: BadgeResponse): Achievement {
  const copy = AXIS_COPY[badge.axis] ?? DEFAULT_COPY
  return {
    axis: badge.axis_label,
    tier: badge.tier,
    name: badge.label,
    icon: ICON_BY_CODE[badge.code] ?? FALLBACK_ICON_BY_AXIS[badge.axis] ?? 'star',
    detail: copy.detail(badge.threshold),
    // 서버가 실제 수치를 주므로 예전의 "이상" 표기가 필요 없다.
    progress: `${badge.current_value}${copy.unit} · ${TIER_LABELS[badge.tier]} 기준 ${badge.threshold}${copy.unit}`,
  }
}

/**
 * 티어 내림차순(골드 → 실버 → 브론즈). 축은 정렬에 관여하지 않는다.
 * 같은 티어끼리는 서버가 준 순서가 유지된다 — Array.sort가 안정 정렬이라 0을 돌려주면 그대로다.
 */
export function sortAchievements(achievements: Achievement[]): Achievement[] {
  return [...achievements].sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier])
}
