import { useAchievementStats, useUserGithub } from '../hooks'
import {
  githubAchievement,
  likeAchievement,
  postAchievement,
  TIER_COLORS,
  TIER_LABELS,
  type Achievement,
} from '../achievements'

/**
 * 업적 배지 — 4축×3티어 초안(게시/받은 좋아요/댓글 활동/GitHub) 중 프론트에서 계산
 * 가능한 3축만 구현했다. "댓글 활동"은 뺐다 — 배지 이름("첫 마디"·"멘토")으로 보면
 * 내가 쓴 댓글 개수가 조건인데, 댓글은 게시글 단위로만 조회되고 작성자 기준으로
 * 모아보는 API가 없어서 프론트만으로는 계산할 방법이 없다(백엔드 필드 추가 필요).
 *
 * 각 축은 달성한 가장 높은 티어 하나만 보여준다(하위 티어는 안 보임 — GitHub 커밋
 * 배지와 같은 관례). 하나도 달성 못 했으면 그 축의 배지 자체를 안 그린다.
 */
export default function AchievementBadges({ userId }: { userId: number }) {
  const { data: stats } = useAchievementStats(userId)
  const { data: github } = useUserGithub(userId)

  const achievements = [
    stats && postAchievement(stats.postCount),
    stats && likeAchievement(stats.receivedLikes),
    githubAchievement(github),
  ].filter((a): a is Achievement => Boolean(a))

  if (achievements.length === 0) return null

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {achievements.map((achievement) => (
        <span
          key={achievement.axis}
          title={`${achievement.axis} · ${TIER_LABELS[achievement.tier]} · ${achievement.description}`}
          className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
          style={{
            color: TIER_COLORS[achievement.tier],
            borderColor: TIER_COLORS[achievement.tier],
            backgroundColor: `color-mix(in srgb, ${TIER_COLORS[achievement.tier]} 14%, transparent)`,
          }}
        >
          <span
            aria-hidden
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: TIER_COLORS[achievement.tier] }}
          />
          {achievement.name}
        </span>
      ))}
    </div>
  )
}
