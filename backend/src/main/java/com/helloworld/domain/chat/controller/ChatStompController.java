package com.helloworld.domain.chat.controller;

import com.helloworld.domain.chat.dto.request.ChatEchoRequest;
import com.helloworld.domain.chat.dto.response.ChatEchoResponse;
import com.helloworld.domain.chat.service.ChatRoomService;
import com.helloworld.global.security.StompPrincipal;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

/**
 * 채팅 STOMP 엔드포인트 (2단계 — 연결·인증·라우팅 점검용).
 *
 * REST 컨트롤러와 달리 ApiResponse 봉투를 쓰지 않는다.
 * STOMP는 요청-응답이 아니라 브로드캐스트 모델이고, 구독자는 메시지 본문만 받기 때문이다.
 * 오류는 응답 봉투가 아니라 ERROR 프레임으로 전달된다.
 *
 * 사용자 식별은 {@code @LoginUserId}가 아니라 Principal로 받는다.
 * 그 어노테이션은 HTTP 요청 기준이라 STOMP 프레임에서는 동작하지 않는다.
 */
@Controller
@RequiredArgsConstructor
public class ChatStompController {

    private final ChatRoomService chatRoomService;

    /**
     * 에코: 발행한 내용을 방 topic으로 그대로 되돌려 보낸다. DB 저장은 하지 않는다.
     *
     * 발행: /app/chat/rooms/{roomId}/echo
     * 수신: /topic/chat/rooms/{roomId}
     *
     * roomId는 클라이언트가 보내는 값이므로 신뢰하지 않고 참여자인지 검사한다.
     * 검사가 없으면 로그인만 한 사용자가 남의 방 번호를 넣어 대화에 끼어들 수 있다.
     */
    @MessageMapping("/chat/rooms/{roomId}/echo")
    @SendTo("/topic/chat/rooms/{roomId}")
    public ChatEchoResponse echo(@DestinationVariable Long roomId,
                                 @Valid @Payload ChatEchoRequest request,
                                 StompPrincipal principal) {
        chatRoomService.validateParticipant(roomId, principal.userId());

        return ChatEchoResponse.of(
                roomId, principal.userId(), request.getContent(), request.getClientMessageId());
    }
}
