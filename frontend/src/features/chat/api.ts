import { apiClient } from '@/api/client'
import type { ApiResponse } from '@/api/types'
import type {
  ChatMessageListResponse,
  ChatRoomListResponse,
  CreateChatRoomRequest,
  CreateChatRoomResponse,
} from './types'

/** 1:1 채팅방 생성/재사용. 이미 상대와 나눈 방이 있으면 새로 안 만들고 그 room_id를 그대로 받는다. */
export async function createChatRoom(targetUserId: number) {
  const request: CreateChatRoomRequest = { target_user_ids: [targetUserId] }
  const { data } = await apiClient.post<ApiResponse<CreateChatRoomResponse>>(
    '/api/chat/rooms',
    request,
  )
  return data.data
}

/** 내가 참여 중인 채팅방 목록 (화면 진입 시 1회 스냅샷 — 페이지네이션 없음). */
export async function getChatRooms() {
  const { data } = await apiClient.get<ApiResponse<ChatRoomListResponse>>(
    '/api/chat/rooms',
  )
  return data.data.rooms
}

/**
 * 방의 메시지 조회. cursor 없으면 초기 로드, before만 과거 방향 페이징,
 * after만 갭 복구 — 동시 지정 안 함(타입에서부터 막아둔다).
 *
 * size를 명시하지 않으면 백엔드 기본값(50)이 나간다 — 무한 스크롤 페이지 크기
 * 공통 규칙(채팅 메시지 20)에 맞추려고 항상 20을 같이 보낸다.
 */
export async function getChatMessages(
  roomId: number,
  cursor?: { before: number } | { after: number },
) {
  const { data } = await apiClient.get<ApiResponse<ChatMessageListResponse>>(
    `/api/chat/rooms/${roomId}/messages`,
    { params: { ...cursor, size: 20 } },
  )
  return data.data
}
