import { useMemo, useState, type CSSProperties } from 'react'
import { useAchievementStats, useUserGithub } from '../hooks'
import { useThemeAttr } from '../../../hooks/useThemeAttr'
import { ACHIEVEMENT_ICONS } from '../achievement-icons'
import {
  githubAchievement,
  likeAchievement,
  postAchievement,
  type Achievement,
  type AchievementTier,
} from '../achievements'
// 툴팁·타일 키프레임(hw-bpop / hw-tip-in / hw-tip-gold / hw-tip-pop / hw-conf)이 여기 있다.
import '../profile.css'

/**
 * 업적 배지 — 48×48 3D 타일 + 티어별 툴팁. handoff 시안
 * (`handoff/src/features/profile/components/AchievementBadges.tsx`)을 옮기되 두 가지를 뺐다:
 *
 *  - **"+N" 오버플로우 타일과 인트로 카운트업 전체.** 시안의 `badgeSplit`은 한 줄에 9개까지
 *    담으므로(B_MAX = max(3, ⌊(520+10)/58⌋)) 축이 3개인 지금은 절대 넘치지 않는다. 카운트업
 *    상태·링 펄스까지 약 100줄이 실행될 수 없는 코드가 되어 제거했다. 축이 늘어나면 시안
 *    파일에서 다시 가져오면 된다(handoff 폴더에 그대로 있다).
 *  - **dark/reduce prop.** 시안은 페이지가 내려줬지만 이 프로젝트엔 그 상위 상태가 없어
 *    MeadowSection과 같은 방식으로 직접 조달한다.
 *
 * 4축×3티어 초안 중 프론트에서 계산 가능한 3축만 구현했다. "댓글 활동"은 뺐다 — 배지
 * 이름("첫 마디"·"멘토")으로 보면 내가 쓴 댓글 개수가 조건인데, 댓글은 게시글 단위로만
 * 조회되고 작성자 기준으로 모아보는 API가 없어서 프론트만으로는 계산할 방법이 없다.
 *
 * 각 축은 달성한 가장 높은 티어 하나만 보여준다(하위 티어는 안 보임 — GitHub 커밋 배지와
 * 같은 관례). 하나도 달성 못 했으면 그 축의 배지 자체를 안 그린다.
 */

/** 티어별 타일 팔레트 — [라이트, 다크]. off/on은 호버 전후. 시안 PAL 그대로. */
const PAL: Record<AchievementTier, [Record<string, string>, Record<string, string>]> = {
  BRONZE: [
    { off: 'linear-gradient(180deg,#f7dfc7 0%,#d3a068 100%)', on: 'linear-gradient(180deg,#fef0e0 0%,#e0b27d 100%)', bdOff: '#d6a172', bdOn: '#c2854a', sh: '#b8834b', fill: '#a4611f', strOff: '#8f5619', strOn: '#6f4210' },
    { off: 'linear-gradient(180deg,#3d2d1f 0%,#241a12 100%)', on: 'linear-gradient(180deg,#503a26 0%,#2c2015 100%)', bdOff: '#57402a', bdOn: '#7c5a36', sh: '#141010', fill: 'rgba(226,173,118,.92)', strOff: '#d9a273', strOn: '#f2c79c' },
  ],
  SILVER: [
    { off: 'linear-gradient(180deg,#f8f9fb 0%,#c7ccd4 100%)', on: 'linear-gradient(180deg,#ffffff 0%,#dde1e8 100%)', bdOff: '#c1c6cf', bdOn: '#a7aeb9', sh: '#a8aeb8', fill: '#6f7682', strOff: '#5f6673', strOn: '#454b56' },
    { off: 'linear-gradient(180deg,#343941 0%,#1f2226 100%)', on: 'linear-gradient(180deg,#434952 0%,#262a30 100%)', bdOff: '#4b515a', bdOn: '#6b7280', sh: '#101215', fill: 'rgba(206,212,222,.92)', strOff: '#c3c9d3', strOn: '#e6eaf0' },
  ],
  GOLD: [
    { off: 'linear-gradient(180deg,#ffeec6 0%,#f0be5a 100%)', on: 'linear-gradient(180deg,#fff8de 0%,#f6ce7c 100%)', bdOff: '#e4ae44', bdOn: '#d29a30', sh: '#c8912f', fill: '#b8801c', strOff: '#8a5e12', strOn: '#6b480b' },
    { off: 'linear-gradient(180deg,#4a3a1c 0%,#2a2113 100%)', on: 'linear-gradient(180deg,#5e4924 0%,#332818 100%)', bdOff: '#6b5227', bdOn: '#8f6e34', sh: '#151109', fill: 'rgba(255,214,142,.94)', strOff: '#f2c977', strOn: '#ffe1a8' },
  ],
}

const HIT: CSSProperties = { position: 'relative', width: 48, height: 48, flex: 'none', borderRadius: 13, cursor: 'pointer', display: 'inline-block', WebkitTapHighlightColor: 'transparent' }
const TILE_BOX: CSSProperties = { position: 'relative', display: 'flex', lineHeight: 0, flex: 'none', width: 48, height: 48 }

/** 타일 배경/그림자 + 아이콘 fill·stroke. 호버 시 3px 떠오르고 아이콘 속이 채워진다. */
function tileStyle(tier: AchievementTier, dark: boolean, on: boolean): { st: CSSProperties; ic: CSSProperties } {
  const c = PAL[tier][dark ? 1 : 0]
  return {
    st: {
      position: 'absolute', inset: 0, borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none',
      transition: 'transform .22s cubic-bezier(.22,.9,.3,1), box-shadow .22s ease, border-color .22s ease, background .28s ease',
      transform: on ? 'translateY(-3px)' : 'translateY(0)',
      background: on ? c.on : c.off,
      border: '1px solid ' + (on ? c.bdOn : c.bdOff),
      boxShadow: on
        ? '0 5px 0 ' + c.sh + ', 0 12px 22px rgba(20,15,5,' + (dark ? '.5' : '.22') + '), inset 0 1px 0 rgba(255,255,255,' + (dark ? '.18' : '.8') + ')' + (tier === 'GOLD' ? ', 0 0 0 4px rgba(233,180,84,.22), 0 0 26px rgba(240,186,80,.45)' : '')
        : '0 3px 0 ' + c.sh + ', 0 6px 12px rgba(20,15,5,' + (dark ? '.42' : '.16') + '), inset 0 1px 0 rgba(255,255,255,' + (dark ? '.12' : '.65') + ')',
    },
    ic: {
      fill: on ? c.fill : 'rgba(0,0,0,0)', stroke: on ? c.strOn : c.strOff,
      transition: 'fill .34s cubic-bezier(.3,.8,.35,1), stroke .24s ease, transform .24s ease',
      transform: on ? 'scale(1.08)' : 'scale(1)',
    },
  }
}

/** 골드 툴팁 콘페티 — [left offset, 상승거리, 좌우이동, w, h, 색, 회전시드] */
const CONF: Array<[number, number, number, number, number, string, number]> = [
  [-6, 58, -74, 7, 4, '#ffd98a', 2], [14, 46, -96, 5, 5, '#fff1cf', 9], [34, 70, -62, 8, 3, '#f0b45a', 4],
  [56, 40, -102, 4, 4, '#ffffff', 6], [78, 66, -70, 7, 4, '#ffd98a', 3], [98, 44, -88, 5, 5, '#e0863c', 8],
  [-2, 30, 66, 6, 4, '#f0b45a', 5], [22, 24, 84, 4, 4, '#fff1cf', 7], [48, 22, 58, 7, 3, '#ffd98a', 2],
  [72, 26, 78, 5, 5, '#ffffff', 9], [92, 20, 62, 6, 4, '#f0b45a', 4], [110, 34, 92, 4, 4, '#ffd98a', 6],
  [-14, 12, -40, 5, 5, '#e0863c', 3], [120, 14, 48, 6, 3, '#fff1cf', 8],
]

function Tooltip({ a, dark, reduce }: { a: Achievement; dark: boolean; reduce: boolean }) {
  const base: CSSProperties = {
    position: 'absolute', bottom: 'calc(100% + 10px)', left: '50%', transform: 'translateX(-50%)', zIndex: 30,
    minWidth: 192, padding: '11px 13px 10px', borderRadius: 8, pointerEvents: 'none',
    background: dark ? '#2a1b0d' : 'var(--color-ink)', border: '1px solid ' + (dark ? '#4a3a22' : 'transparent'),
    boxShadow: '0 6px 18px rgba(180,90,10,.35)', color: '#fff', textAlign: 'left',
  }
  // 브론즈는 담백한 다크 툴팁 — 실버/골드만 화려하게 차별화하는 게 시안 의도다.
  if (a.tier === 'BRONZE') {
    return (
      <div role="tooltip" style={{ ...base, ...(reduce ? {} : { animation: 'hw-tip-in .18s cubic-bezier(.2,.85,.3,1) both' }) }}>
        <div style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: 13, lineHeight: 1.4, letterSpacing: '-0.01em' }}>{a.name}</div>
        <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11.5, lineHeight: 1.6, marginTop: 4, color: 'rgba(255,255,255,.92)', wordBreak: 'keep-all' }}>{a.detail}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9.5, lineHeight: 1.5, letterSpacing: '0.06em', marginTop: 8, paddingTop: 7, borderTop: '1px solid rgba(255,255,255,.35)', color: 'rgba(255,255,255,.78)' }}>{a.progress}</div>
      </div>
    )
  }
  const gold = a.tier === 'GOLD'
  const tip: CSSProperties = {
    ...base,
    minWidth: gold ? 240 : 214, padding: gold ? '15px 18px 14px' : '13px 15px 12px', borderRadius: 12,
    bottom: gold ? 'calc(100% + 15px)' : 'calc(100% + 13px)',
    background: gold ? 'linear-gradient(158deg, #4a3410 0%, #2b1d09 52%, #180f06 100%)' : 'linear-gradient(158deg, #33383e 0%, #21252a 54%, #14171a 100%)',
    border: gold ? '1px solid #e2b155' : '1px solid #c3ccd6',
    boxShadow: gold
      ? '0 18px 40px rgba(120,72,6,.42), 0 0 0 4px rgba(226,177,85,.2), 0 0 22px rgba(255,196,84,.22), inset 0 1px 0 rgba(255,229,170,.34)'
      : '0 14px 32px rgba(40,52,66,.38), 0 0 0 3px rgba(195,204,214,.14), inset 0 1px 0 rgba(255,255,255,.22)',
    color: gold ? '#ffeecb' : '#eef2f6', willChange: 'transform', backfaceVisibility: 'hidden',
    ...(reduce ? {} : { animation: 'hw-tip-gold .34s cubic-bezier(.18,.9,.28,1.04) both' }),
  }
  // 제목은 금속 그라디언트를 텍스트에 클립하고 천천히 맥동시킨다(hw-tip-pop).
  const titleSt: CSSProperties = {
    position: 'relative', display: 'block', width: 'fit-content', fontFamily: 'var(--font-sans)', fontWeight: 700,
    fontSize: gold ? 16 : 14.5, lineHeight: 1.4, letterSpacing: gold ? '-0.015em' : '-0.012em', marginTop: gold ? 5 : 4,
    backgroundImage: gold ? 'linear-gradient(178deg, #fff6dc 8%, #f7d18a 52%, #e0a63f 100%)' : 'linear-gradient(178deg, #ffffff 8%, #dfe6ee 50%, #a9b6c4 100%)',
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
    textShadow: gold ? '0 1px 0 rgba(0,0,0,.25), 0 1px 5px rgba(255,196,84,.3)' : '0 1px 0 rgba(0,0,0,.22), 0 1px 4px rgba(198,214,232,.24)',
    backfaceVisibility: 'hidden',
    ...(reduce ? {} : { transformOrigin: 'center center', willChange: 'transform', animation: `hw-tip-pop ${gold ? '3.2s' : '3.6s'} cubic-bezier(.3,1.5,.4,1) ${gold ? '.18s' : '.2s'} infinite` }),
  }
  return (
    <div role="tooltip" style={tip}>
      {gold && !reduce && CONF.map((c, i) => (
        <span key={i} style={{
          position: 'absolute', left: 30 + c[0], top: 44, width: c[3], height: c[4],
          borderRadius: i % 3 === 0 ? '50%' : 1, background: c[5], pointerEvents: 'none', zIndex: 2,
          '--tx': c[2] * 0.34 + 'px', '--ty': -c[1] + 'px', '--rot': c[6] * 47 - 120 + 'deg',
          animation: `hw-conf ${(0.72 + (i % 5) * 0.07).toFixed(2)}s cubic-bezier(.14,.7,.32,1) ${(0.16 + (i % 4) * 0.03).toFixed(2)}s both`,
        } as CSSProperties} />
      ))}
      <div style={{
        position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--font-mono)', fontSize: 8.5, lineHeight: 1.5,
        letterSpacing: '0.16em', textTransform: 'uppercase', color: gold ? '#f5cd83' : '#dbe3ec',
        padding: '1.5px 6px', borderRadius: 999, border: '1px solid ' + (gold ? 'rgba(240,196,115,.38)' : 'rgba(210,220,232,.36)'), background: gold ? 'rgba(255,205,120,.1)' : 'rgba(220,230,242,.1)',
      }}>{gold ? '★ Gold' : '◆ Silver'}</div>
      <div style={titleSt}>{a.name}</div>
      <div style={{ position: 'relative', transform: 'translateZ(0)', backfaceVisibility: 'hidden', fontFamily: 'var(--font-sans)', fontSize: gold ? 12.5 : 12, lineHeight: gold ? 1.7 : 1.65, marginTop: gold ? 6 : 5, color: gold ? 'rgba(255,238,208,.9)' : 'rgba(236,242,248,.88)', wordBreak: 'keep-all' }}>{a.detail}</div>
      <div style={{ position: 'relative', transform: 'translateZ(0)', backfaceVisibility: 'hidden', fontFamily: 'var(--font-mono)', fontSize: gold ? 10 : 9.5, lineHeight: 1.5, letterSpacing: '0.1em', marginTop: gold ? 9 : 8, paddingTop: gold ? 8 : 7, borderTop: '1px solid ' + (gold ? 'rgba(232,186,100,.34)' : 'rgba(197,208,220,.3)'), color: gold ? '#f0c473' : '#c9d4e0' }}>{a.progress}</div>
      {/* 말풍선 꼬리 — 타일을 가리키는 45° 회전 사각형 */}
      <div style={{ position: 'absolute', left: '50%', bottom: -6, width: gold ? 11 : 10, height: gold ? 11 : 10, marginLeft: gold ? -5.5 : -5, transform: 'rotate(45deg)', background: gold ? 'linear-gradient(135deg, #241708 0%, #180f06 100%)' : 'linear-gradient(135deg, #1b1f23 0%, #14171a 100%)', borderRight: '1px solid ' + (gold ? '#e2b155' : '#c3ccd6'), borderBottom: '1px solid ' + (gold ? '#e2b155' : '#c3ccd6') }} />
    </div>
  )
}

export default function AchievementBadges({ userId }: { userId: number }) {
  const { data: stats } = useAchievementStats(userId)
  const { data: github } = useUserGithub(userId)
  const [hover, setHover] = useState(-1)
  const dark = useThemeAttr()
  const reduce = useMemo(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    [],
  )

  const achievements = [
    stats && postAchievement(stats.postCount, stats.truncated),
    stats && likeAchievement(stats.receivedLikes, stats.truncated),
    githubAchievement(github),
  ].filter((a): a is Achievement => Boolean(a))

  if (achievements.length === 0) return null

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2.5">
      {achievements.map((a, i) => {
        const on = hover === i
        const t = tileStyle(a.tier, dark, on)
        return (
          <div
            key={a.axis}
            // 데이터가 늦게 도착해 타일이 마운트되는 순간을 등장 애니메이션으로 쓴다(시안 hw-bpop).
            style={reduce ? TILE_BOX : { ...TILE_BOX, animation: `hw-bpop .52s cubic-bezier(.24,1.45,.4,1) ${i * 105}ms both` }}
          >
            <div
              role="button"
              tabIndex={0}
              aria-label={`${a.axis} · ${a.name} — ${a.detail} ${a.progress}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(-1)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(-1)}
              onClick={() => setHover(i)}
              style={{ ...HIT, pointerEvents: 'auto' }}
            >
              <div style={t.st}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={t.ic}>
                  {(ACHIEVEMENT_ICONS[a.icon] || ACHIEVEMENT_ICONS.star).map((d, di) => (
                    <path key={di} d={d} />
                  ))}
                </svg>
              </div>
            </div>
            {on && <Tooltip a={a} dark={dark} reduce={reduce} />}
          </div>
        )
      })}
    </div>
  )
}
