/**
 * 목록 미리보기용 발췌 — Markdown 문법 기호를 걷어낸 평문.
 * 피드 카드(PostCard)와 검색 결과(features/search)가 같이 쓴다.
 * 컴포넌트가 아니라 components/ 승격 대상은 아니고, 공용 유틸 폴더는 폴더 구조에 없어
 * 원 소속(feed)에 둔 채 search가 import한다 — 세 번째 사용처가 생기면 팀과 위치를 합의한다.
 */
export function toExcerpt(markdown: string): string {
  if (!markdown) return ''
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // 코드 블록
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // 이미지
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // 링크 → 텍스트만
    .replace(/^#{1,6}\s+/gm, '') // 헤딩
    .replace(/[*_`>~]/g, '') // 강조·인용 기호
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * 본문 첫 헤딩을 제목으로 분리 — 시안 피드 카드(제목 + 요약) 매핑용.
 * 서버에 title 컬럼이 없어 마크다운 첫 헤딩을 제목으로 쓴다. 헤딩이 없으면 title은 null이고
 * 카드는 요약문만 그린다. body는 헤딩을 뺀 나머지 원문(발췌는 toExcerpt로 이어서).
 */
export function splitContent(markdown: string): { title: string | null; body: string } {
  const match = markdown.match(/^#{1,6}\s+(.+)$/m)
  if (!match) return { title: null, body: markdown }
  return { title: toExcerpt(match[1]), body: markdown.replace(match[0], '') }
}

/**
 * 작성자 표시명 — 닉네임 미설정 유저(가입 직후) 폴백.
 * 서버 non_null 직렬화라 nickname이 null이면 키 자체가 생략된다 (types.ts PostAuthor).
 */
export function displayNickname(author: { nickname?: string | null }): string {
  return author.nickname ?? '이름 미설정'
}

/** "방금 전 / n분 전 / n시간 전 / n일 전 / 날짜" — 피드 카드·댓글 공용. */
export function formatRelativeTime(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return '방금 전'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}일 전`
  return new Date(iso).toLocaleDateString('ko-KR')
}
