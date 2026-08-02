/**
 * 프로필 이미지가 없으면 닉네임 첫 글자로 대체하는 원형 아바타.
 * feed 전용이었다가 search가 두 번째 사용처가 되어 승격했다 (CLAUDE.md 배치 규칙).
 * PostAuthor 등 어떤 타입이든 nickname·profile_image_url만 있으면 받는다 (구조적 타이핑).
 */
export default function UserAvatar({
  user,
  className = 'h-9 w-9',
}: {
  user: { nickname: string; profile_image_url: string | null }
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
      {user.nickname.charAt(0)}
    </span>
  )
}
