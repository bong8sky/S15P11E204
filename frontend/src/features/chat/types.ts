/**
 * GET /api/users/search?keyword= 의 data.
 *
 * 실제 명세 문서(상태: 개발 예정)는 이 API를 ApiResponse 래퍼 없이 camelCase
 * (`{ "users": [{ "memberId", "nickname", "profileImageUrl" }] }`)로 적어뒀지만,
 * 이 프로젝트는 모든 API가 예외 없이 ApiResponse + snake_case다(백엔드 Jackson 전역
 * 설정 + CLAUDE.md 절대 규칙). 아직 구현 전이라 실제로 만들어지면 컨벤션을 따를
 * 가능성이 높다고 보고, 여기서는 프로젝트 컨벤션 기준으로 타입을 맞춘다.
 * 실제 구현 시 이 부분(필드명·래퍼 유무)을 명세서와 대조해 확인할 것.
 */
export interface ChatUserSearchResult {
  user_id: number
  nickname: string | null
  profile_image_url: string | null
}

export interface ChatUserSearchResponse {
  users: ChatUserSearchResult[]
}

/**
 * POST /api/chat/rooms 요청/응답.
 * 실제 백엔드(feature/be-chat, ChatRoomController)로 확인 완료한 진짜 계약 —
 * target_user_ids(원소 1개=DIRECT, 2개 이상=GROUP), 응답에 room_type 포함.
 * 지금 UI 흐름(1:1 DM)에서는 항상 원소 1개만 보낸다.
 */
export interface CreateChatRoomRequest {
  target_user_ids: number[]
}

export interface CreateChatRoomResponse {
  room_id: number
  room_type: 'DIRECT' | 'GROUP'
  is_new: boolean
}

/**
 * GET /api/chat/rooms 의 data. 화면 진입 시 1회 스냅샷 — 실시간 갱신(새 메시지·뱃지)은
 * 이 API가 아니라 개인 큐 push 몫(아직 미구현).
 *
 * 실제 명세엔 페이지네이션이 없다 — cursor/size 없이 전체를 한 번에 준다. DM 방
 * 개수는 피드처럼 무한히 쌓이지 않는다고 보고 뺀 것으로 보여, 무한 스크롤 없이
 * 그대로 따른다. 다른 명세들과 같은 이유(ApiResponse+snake_case)로 컨벤션에 맞췄다.
 */
export interface ChatRoomParticipant {
  user_id: number
  nickname: string | null
  profile_image_url: string | null
}

export interface ChatRoomLastMessage {
  content: string
  sent_at: string
}

export interface ChatRoomSummary {
  room_id: number
  /** 나를 제외한 참여자 목록. 1:1이면 원소 1개. */
  participants: ChatRoomParticipant[]
  last_message: ChatRoomLastMessage
  unread_count: number
}

export interface ChatRoomListResponse {
  rooms: ChatRoomSummary[]
}

/**
 * GET /api/chat/rooms/{room_id}/messages 의 data.
 * 커서(before/after) 하나로 3가지 용도를 겸한다 — 파라미터 없음=입장 초기 로드(최신 20개),
 * before={message_id}=위로 스크롤(과거 방향), after={message_id}=재연결 갭 복구.
 * before·after 동시 지정 불가. message_id는 단조 증가 — 정렬·커서 기준.
 *
 * 이 API 호출 자체가 "읽음 처리" 부수효과를 가진다(서버가 안읽음 카운트 리셋) — 아직
 * 실제 구현 전이라 msw에서도 흉내만 낸다(대화 목록 캐시 무효화로 뱃지 사라지게).
 * 방 topic으로 READ 이벤트를 브로드캐스트하는 부분은 WebSocket 단계에서 붙일 것.
 */
export interface ChatMessage {
  message_id: number
  sender_id: number
  content: string
  sent_at: string
}

export interface ChatMessageListResponse {
  /** 시간 오름차순(과거 → 최신). */
  messages: ChatMessage[]
  /** before 방향(과거)에 더 있는지 — 무한 스크롤 종료 판단용. */
  has_more: boolean
}
