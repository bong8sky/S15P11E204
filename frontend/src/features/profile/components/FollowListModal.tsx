import { Link, useNavigate, useParams } from 'react-router-dom'
import Modal from '@/components/Modal'
import { useAuthStore } from '@/stores/useAuthStore'
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver'
import {
  useFollowerCount,
  useFollowerList,
  useFollowingCount,
  useFollowingList,
} from '../hooks'
import FollowButton from './FollowButton'

/**
 * 팔로워/팔로잉 목록 모달. 생김새는 시안 PeopleModal 그대로다 —
 * 밑줄 탭 · 닫기 X · 40px 아바타 행 · 행 끝 팔로우 토글.
 *
 * 라우트로 열린다(`/users/:userId/followers`) — ProfilePage가 마운트된 채로 그 위에 얹힌다.
 * 시안은 부모의 useState로 여닫지만 우리는 자식 라우트를 유지한다: URL이 바뀌므로
 * 뒤로가기로 닫히고, 링크 공유·새로고침도 동작한다.
 * ESC·외부 클릭 닫기·포커스 트랩은 공통 Modal이 처리한다.
 *
 * 명세: 탭 전환 · 20명씩 무한 스크롤 · ESC/외부 클릭 닫기
 *       빈 상태 "아직 팔로워가 없어요" / "아직 팔로우한 사용자가 없어요"
 */

/** 밑줄 탭 (시안 PeopleModal `tab()`). */
function tabClass(on: boolean) {
  return [
    'min-h-10 border-b-2 px-0.5 pb-[11px] text-[14px] font-semibold tabular-nums transition-colors',
    on ? 'border-brand text-ink' : 'text-ink/50 hover:text-ink border-transparent',
  ].join(' ')
}

export default function FollowListModal({ tab }: { tab: 'followers' | 'following' }) {
  const { userId: rawUserId } = useParams()
  const myUserId = useAuthStore((state) => state.userId)
  const userId = rawUserId === 'me' ? (myUserId ?? undefined) : Number(rawUserId)
  const navigate = useNavigate()

  const close = () => navigate(`/users/${rawUserId}`, { replace: true })
  const title = tab === 'followers' ? '팔로워' : '팔로잉'

  const { data: followerCount } = useFollowerCount(userId)
  const { data: followingCount } = useFollowingCount(userId)

  const followingQuery = useFollowingList(tab === 'following' ? userId : undefined)
  const followerQuery = useFollowerList(tab === 'followers' ? userId : undefined)
  const { data, isPending, hasNextPage, fetchNextPage, isFetchingNextPage } =
    tab === 'following' ? followingQuery : followerQuery

  const users = data?.pages.flatMap((page) => page.content) ?? []

  // 목록 맨 아래 sentinel이 보이면 다음 페이지를 부른다.
  const sentinelRef = useIntersectionObserver(fetchNextPage, {
    enabled: hasNextPage && !isFetchingNextPage,
  })

  return (
    <Modal
      onClose={close}
      label={`${title} 목록`}
      bare
      className="flex max-h-[min(600px,84vh)] max-w-[440px] flex-col overflow-hidden"
    >
      <div className="flex flex-none items-center justify-between gap-3 pt-3.5 pr-2 pl-5">
        <div className="flex items-center gap-5">
          <Link to={`/users/${rawUserId}/followers`} replace className={tabClass(tab === 'followers')}>
            팔로워 {(followerCount ?? 0).toLocaleString()}
          </Link>
          <Link to={`/users/${rawUserId}/following`} replace className={tabClass(tab === 'following')}>
            팔로잉 {(followingCount ?? 0).toLocaleString()}
          </Link>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="닫기"
          className="text-ink/55 hover:text-ink mb-[5px] flex h-11 w-11 flex-none items-center justify-center rounded-md transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <div className="bg-line h-px" />

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1.5 pb-4">
        {isPending && <p className="text-ink-muted py-3 text-sm">불러오는 중...</p>}

        {!isPending && users.length === 0 && (
          <p className="text-ink-muted py-3 text-sm">
            {tab === 'followers' ? '아직 팔로워가 없어요' : '아직 팔로우한 사용자가 없어요'}
          </p>
        )}

        {users.map((user) => (
          <div key={user.user_id} className="border-line flex items-center gap-3 border-b py-3">
            <Link to={`/users/${user.user_id}`} onClick={close} className="flex-none">
              {user.profile_image_url ? (
                <img
                  src={user.profile_image_url}
                  alt={user.nickname ?? '프로필 이미지'}
                  className="border-line h-10 w-10 rounded-full border object-cover"
                />
              ) : (
                <div className="border-line bg-surface-sunken text-ink flex h-10 w-10 items-center justify-center rounded-full border text-[17px] font-semibold">
                  {(user.nickname ?? '?').charAt(0)}
                </div>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                to={`/users/${user.user_id}`}
                onClick={close}
                className="text-ink block truncate text-[14px] font-semibold hover:underline"
              >
                {user.nickname ?? '닉네임 미설정'}
              </Link>
              {user.introduce && (
                <p className="text-ink/[.58] mt-0.5 truncate text-[12.5px] break-keep">
                  {user.introduce}
                </p>
              )}
            </div>
            {myUserId !== user.user_id && (
              <FollowButton userId={user.user_id} initialIsFollowing={user.is_following} />
            )}
          </div>
        ))}

        {/* 무한 스크롤 트리거. 눈에 안 보여도 되고, 다음 페이지 있을 때만 관찰 대상으로 둔다. */}
        {hasNextPage && <div ref={sentinelRef} className="h-1" />}
        {isFetchingNextPage && (
          <p className="text-ink-muted py-2 text-center text-sm">불러오는 중...</p>
        )}
      </div>
    </Modal>
  )
}
