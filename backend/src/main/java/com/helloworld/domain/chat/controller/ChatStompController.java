package com.helloworld.domain.chat.controller;

import com.helloworld.domain.chat.dto.request.ChatMessageSendRequest;
import com.helloworld.domain.chat.dto.request.ChatReadRequest;
import com.helloworld.domain.chat.dto.response.ChatReadEvent;
import com.helloworld.domain.chat.service.ChatMessageService;
import com.helloworld.global.security.StompPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

/**
 * 채팅 STOMP 엔드포인트.
 *
 * REST 컨트롤러와 달리 ApiResponse 봉투를 쓰지 않는다.
 * STOMP는 요청-응답이 아니라 브로드캐스트 모델이고, 구독자는 메시지 본문만 받기 때문이다.
 * 오류는 봉투가 아니라 ERROR 프레임으로 전달된다.
 *
 * 사용자 식별은 {@code @LoginUserId}가 아니라 Principal로 받는다.
 * 그 어노테이션은 HTTP 요청 기준이라 STOMP 프레임에서는 동작하지 않는다.
 */
@Controller
@RequiredArgsConstructor
public class ChatStompController {

    private static final String ROOM_TOPIC = "/topic/chat/rooms/";

    private final ChatMessageService chatMessageService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 메시지 전송.
     *
     * 발행: /app/chat/rooms/{roomId}/messages
     * 수신: /topic/chat/rooms/{roomId}
     *
     * {@code @SendTo}를 쓰지 않고 직접 발송하는 이유:
     * 같은 client_message_id로 재시도가 오면 새로 저장하지 않는데, 그때도 브로드캐스트하면
     * 방 사람들에게 같은 메시지가 두 번 보인다. 새로 저장된 경우에만 뿌려야 한다.
     *
     * roomId는 클라이언트가 보내는 값이므로 신뢰하지 않는다(서비스에서 참여자 검증).
     */
    @MessageMapping("/chat/rooms/{roomId}/messages")
    public void send(@DestinationVariable Long roomId,
                     @Valid @Payload ChatMessageSendRequest request,
                     StompPrincipal principal) {
        ChatMessageService.SendResult result =
                chatMessageService.send(roomId, principal.userId(), request);

        if (result.created()) {
            messagingTemplate.convertAndSend(ROOM_TOPIC + roomId, result.message());
        }
        // 중복 전송이면 아무것도 뿌리지 않는다.
        // 보낸 사람은 첫 전송 때 이미 브로드캐스트를 받았고, 못 받았다면
        // 재연결 후 갭 복구(GET /api/chat/rooms/{roomId}/messages?after=...)로 따라잡는다.
    }

    /**
     * 읽음 처리.
     *
     * 발행: /app/chat/rooms/{roomId}/read
     * 수신: /topic/chat/rooms/{roomId}/read
     *
     * 읽음 이벤트를 별도 주소로 보내는 이유: 메시지 주소(/topic/chat/rooms/{roomId})와 섞으면
     * 구독자가 payload를 보고 "메시지인지 읽음 알림인지" 매번 분기해야 한다.
     *
     * 읽음 위치가 실제로 앞으로 갔을 때만 뿌린다. 화면을 열어둔 채 스크롤만 해도
     * 이벤트가 계속 날아가면 상대 화면이 불필요하게 갱신된다.
     */
    @MessageMapping("/chat/rooms/{roomId}/read")
    public void read(@DestinationVariable Long roomId,
                     @Valid @Payload ChatReadRequest request,
                     StompPrincipal principal) {
        boolean moved = chatMessageService.markAsRead(
                roomId, principal.userId(), request.getLastReadMessageId());

        if (moved) {
            messagingTemplate.convertAndSend(ROOM_TOPIC + roomId + "/read",
                    ChatReadEvent.of(roomId, principal.userId(), request.getLastReadMessageId()));
        }
    }
}
