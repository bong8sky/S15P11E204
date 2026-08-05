/**
 * 프로필 이미지가 없으면 닉네임 첫 글자로 대체하는 원형 아바타.
 * feed 전용이었다가 search가 두 번째 사용처가 되어 승격했다 (CLAUDE.md 배치 규칙).
 * PostAuthor 등 어떤 타입이든 nickname·profile_image_url만 있으면 받는다 (구조적 타이핑).
 * 서버가 non_null 직렬화로 키를 아예 생략하는 경우(undefined)도 없음으로 처리한다 —
 * 닉네임 미설정 유저(가입 직후)는 nickname 키도 안 온다.
 */
export default function UserAvatar({
  user,
  className = 'h-9 w-9',
}: {
  user: { nickname?: string | null; profile_image_url?: string | null }
  className?: string
}) {
  if (user.profile_image_url) {
    return (
      <img
        src={user.profile_image_url}
        alt=""
        className={`${className} shrink-0 rounded-full object-cover`}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={`${className} bg-brand-subtle text-brand flex shrink-0 items-center justify-center rounded-full text-sm font-semibold`}
    >
      {user.nickname?.charAt(0) ?? '?'}
    </span>
  )
}
