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
 * 커서(before/after) 하나로 3가지 용도를 겸한다 — 파라미터 없음=입장 초기 로드,
 * before={message_id}=위로 스크롤(과거 방향), after={message_id}=재연결 갭 복구.
 * before·after 동시 지정 불가. message_id는 단조 증가 — 정렬·커서 기준.
 *
 * 실제 백엔드(feature/be-chat-message, ChatMessageController/ChatMessageResponse)로
 * 확인 완료한 진짜 계약 — 처음 msw로 흉내 냈던 has_more 대신 page_info 객체를 쓴다.
 * 이 API 호출 자체가 "읽음 처리" 부수효과를 가진다는 명세였지만, 백엔드엔 아직 그
 * 로직이 없다(순수 조회만) — 안읽음 카운트 리셋은 다음 단계에서 백엔드가 붙일 것.
 */
export interface ChatMessage {
  message_id: number
  room_id: number
  sender_id: number
  /** TEXT / IMAGE / VIDEO / SYSTEM. 지금 UI는 TEXT만 렌더링한다. */
  message_type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'SYSTEM'
  /** 삭제된 메시지면 서버가 이미 "삭제된 메시지입니다."로 치환해서 내려준다(원문 아님). */
  content: string
  client_message_id: string | null
  is_deleted: boolean
  sent_at: string
}

export interface ChatMessagePageInfo {
  /** before 방향(과거)에 더 있는지 — 위로 무한 스크롤 종료 판단용. */
  has_previous: boolean
  /** after 방향(최신)에 더 있는지 — 갭 복구를 한 번 더 해야 하는지 판단용. */
  has_next: boolean
  /** 이 응답에서 가장 오래된 message_id. 다음 before 커서로 그대로 쓴다. 빈 응답이면 null. */
  oldest_message_id: number | null
  /** 이 응답에서 가장 최신 message_id. 다음 after 커서로 그대로 쓴다. 빈 응답이면 null. */
  newest_message_id: number | null
}

export interface ChatMessageListResponse {
  /** 시간 오름차순(과거 → 최신). */
  messages: ChatMessage[]
  page_info: ChatMessagePageInfo
}

/**
 * STOMP SUBSCRIBE /topic/chat/rooms/{room_id} 수신 프레임.
 *
 * 실제 백엔드(ChatStompController)로 확인 완료 — 처음 설계 때 가정했던
 * `{ type: 'MESSAGE' | 'READ', ... }` 판별 유니언은 실제와 다르다. 서버는 REST 조회와
 * 완전히 같은 ChatMessageResponse(=ChatMessage) 객체를 그대로 방 topic에 뿌린다 —
 * type 필드 자체가 없다. 그래서 지금은 이 topic에 오는 프레임 = 항상 새 메시지 하나다.
 *
 * ⚠️ 읽음 이벤트(SEND /app/chat/rooms/{room_id}/read)는 백엔드에 아직 핸들러가 없다
 * (ChatStompController엔 send 매핑만 있음). 이 topic으로 읽음 이벤트가 오게 될지,
 * 온다면 어떤 필드로 메시지와 구분할지 아직 정해진 바가 없다 — 백엔드가 붙이면
 * features/chat/hooks.ts의 handleFrame을 다시 확인할 것.
 */
export type RoomTopicMessageFrame = ChatMessage

/**
 * STOMP SEND /app/chat/rooms/{room_id}/messages 발행 payload.
 * 실제 백엔드(ChatMessageSendRequest)로 확인 완료 — content 최대 1000자(팀 합의값,
 * 백엔드도 @Size(max=1000)로 동일하게 적용됨). client_message_id는 클라이언트가
 * 만드는 멱등키(UUID 등, 최대 64자) — 형식은 자유라 features/chat/hooks.ts에서 임의로 만든다.
 */
export interface SendChatMessageRequest {
  client_message_id: string
  content: string
}

/**
 * 낙관적으로 렌더링 중인, 아직 서버 에코로 확정 안 된 메시지.
 * 'pending' = 에코 대기 중, 'failed' = 타임아웃(10초, 명세에 값 없어 임의 설정) 안에
 * 에코가 안 와서 실패 처리 — 재전송/삭제 버튼을 보여준다.
 */
export interface PendingChatMessage {
  client_message_id: string
  content: string
  sent_at: string
  status: 'pending' | 'failed'
}
