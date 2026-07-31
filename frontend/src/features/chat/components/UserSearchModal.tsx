import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Modal from '@/components/Modal'
import { useDebounce } from '@/hooks/useDebounce'
import { useChatUserSearch, useCreateChatRoom } from '../hooks'

/**
 * '새 대화' 상대를 닉네임으로 찾아서 1:1 채팅방을 만드는(또는 재사용하는) 모달.
 * 입력은 300ms 디바운스 후 검색한다 (백엔드 사용자 검색 명세 기준).
 */
export default function UserSearchModal({ onClose }: { onClose: () => void }) {
  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebounce(keyword, 300)
  const hasQuery = debouncedKeyword.trim().length > 0

  const { data: users, isPending } = useChatUserSearch(debouncedKeyword)
  const { mutate: createRoom, isPending: isCreating } = useCreateChatRoom()
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()

  function handleStartChat(userId: number) {
    setErrorMessage('')
    createRoom(userId, {
      onSuccess: (room) => {
        onClose()
        navigate(`/chat/${room.room_id}`)
      },
      onError: () => setErrorMessage('채팅방을 시작하지 못했습니다.'),
    })
  }

  return (
    <Modal onClose={onClose} label="새 대화" className="flex max-w-md flex-col">
      <input
        type="text"
        autoFocus
        placeholder="닉네임으로 검색"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        className="border-line rounded-lg border px-3 py-2 text-sm"
      />

      <div className="mt-3 flex max-h-80 flex-col gap-1 overflow-y-auto">
        {!hasQuery && (
          <p className="text-ink-muted text-sm">닉네임을 입력해 대화 상대를 찾아보세요.</p>
        )}
        {hasQuery && isPending && <p className="text-ink-muted text-sm">검색 중...</p>}
        {hasQuery && !isPending && users?.length === 0 && (
          <p className="text-ink-muted text-sm">검색 결과가 없어요</p>
        )}

        {users?.map((user) => (
          <div key={user.user_id} className="flex items-center gap-3 py-2">
            {user.profile_image_url ? (
              <img
                src={user.profile_image_url}
                alt=""
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="border-line bg-surface-muted text-ink-muted flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold">
                {(user.nickname ?? '?').charAt(0)}
              </div>
            )}
            <p className="text-ink flex-1 truncate text-sm font-medium">
              {user.nickname ?? '닉네임 미설정'}
            </p>
            <button
              type="button"
              onClick={() => handleStartChat(user.user_id)}
              disabled={isCreating}
              className="bg-brand hover:bg-brand-hover rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors disabled:opacity-50"
            >
              대화 시작
            </button>
          </div>
        ))}
      </div>

      {errorMessage && <p className="text-danger mt-2 text-sm">{errorMessage}</p>}
    </Modal>
  )
}
