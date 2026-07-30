import { useNavigate, useParams } from 'react-router-dom'
import Modal from '@/components/Modal'

/**
 * 팔로워/팔로잉 목록 모달.
 *
 * 라우트로 열린다(`/users/:userId/followers`) — ProfilePage가 마운트된 채로 그 위에 얹힌다.
 * URL이 바뀌므로 뒤로가기로 닫히고, 링크 공유·새로고침도 동작한다.
 * ESC·외부 클릭 닫기는 공통 Modal이 처리한다.
 *
 * 명세: 탭 전환 · 20명씩 무한 스크롤 · ESC/외부 클릭 닫기
 *       빈 상태 "아직 팔로워가 없어요" / "아직 팔로우한 사용자가 없어요"
 */
export default function FollowListModal({ tab }: { tab: 'followers' | 'following' }) {
  const { userId } = useParams()
  const navigate = useNavigate()

  const close = () => navigate(`/users/${userId}`, { replace: true })
  const title = tab === 'followers' ? '팔로워' : '팔로잉'

  return (
    <Modal onClose={close} label={title} className="max-w-md">
      <p className="text-ink font-semibold">{title}</p>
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
    </Modal>
  )
}
