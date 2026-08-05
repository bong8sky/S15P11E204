import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateChatRoom } from '../hooks'

/**
 * 프로필 페이지의 "메시지 보내기" — 검색 없이 이미 알고 있는 상대 user_id로 바로
 * 채팅방을 생성/재사용(POST /api/chat/rooms)하고 그 방으로 이동한다.
 */
export default function StartChatButton({ userId }: { userId: number }) {
  const navigate = useNavigate()
  const { mutate: createRoom, isPending } = useCreateChatRoom()
  const [errorMessage, setErrorMessage] = useState('')

  function handleClick() {
    setErrorMessage('')
    createRoom([userId], {
      onSuccess: (room) => navigate(`/chat/${room.room_id}`),
      onError: () => setErrorMessage('채팅방을 시작하지 못했습니다.'),
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="border-brand text-brand hover:bg-brand-subtle rounded-lg border px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-50"
      >
        메시지 보내기
      </button>
      {errorMessage && <p className="text-danger text-xs">{errorMessage}</p>}
    </div>
  )
}
