import { useNavigate, useParams } from 'react-router-dom'

/**
 * 팔로워/팔로잉 목록 모달.
 *
 * 라우트로 열린다(`/users/:userId/followers`) — ProfilePage가 마운트된 채로 그 위에 얹힌다.
 * URL이 바뀌므로 뒤로가기로 닫히고, 링크 공유·새로고침도 동작한다.
 *
 * 명세: 탭 전환 · 20명씩 무한 스크롤 · ESC/외부 클릭 닫기
 *       빈 상태 "아직 팔로워가 없어요" / "아직 팔로우한 사용자가 없어요"
 */
export default function FollowListModal({ tab }: { tab: 'followers' | 'following' }) {
  const { userId } = useParams()
  const navigate = useNavigate()

  const close = () => navigate(`/users/${userId}`, { replace: true })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={close}
    >
      <div
        className="bg-surface w-full max-w-md rounded-xl p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-ink font-semibold">
          {tab === 'followers' ? '팔로워' : '팔로잉'}
        </p>
        <p className="text-ink-muted mt-1 text-sm">
          /users/{userId}/{tab}
        </p>
        <button
          type="button"
          onClick={close}
          className="text-ink-muted hover:text-ink mt-4 text-sm"
        >
          닫기
        </button>
      </div>
    </div>
  )
}
