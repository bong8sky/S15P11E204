import { useParams } from 'react-router-dom'
import PageStub from '@/components/PageStub'

/**
 * 채팅방.
 *
 * WebSocket 연결은 여기서 만들지 않는다 — 앱 전역 1개(CLAUDE.md 규칙 5).
 * 이 화면은 입장 시 방 topic 구독을 등록하고 퇴장 시 해제만 한다.
 */
export default function ChatRoomPage() {
  const { roomId } = useParams()

  return (
    <PageStub
      title={`채팅방 #${roomId}`}
      route="/chat/:roomId"
      apis={[
        'GET /api/chat/rooms/{room_id}/messages?cursor=&size=20',
        'STOMP SUBSCRIBE /topic/room/{room_id}  (입장 시 등록, 퇴장 시 해제)',
        'STOMP SEND  (메시지 전송)',
      ]}
      note="말풍선 그루핑(동일 발신자 1분 내)·날짜 구분선·300자 제한·전송 실패 시 재전송/수정/삭제. 재연결은 지수 백오프 5회 후 '연결에 실패했습니다. 새로고침 해주세요'."
    />
  )
}
