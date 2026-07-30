import type { PostAuthor } from '../types'

/** 프로필 이미지가 없으면 닉네임 첫 글자로 대체하는 원형 아바타. */
export default function UserAvatar({
  user,
  className = 'h-9 w-9',
}: {
  user: PostAuthor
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
