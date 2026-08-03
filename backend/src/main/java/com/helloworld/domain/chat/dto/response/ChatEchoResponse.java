package com.helloworld.domain.chat.dto.response;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;

/**
 * 에코 응답. 방 topic으로 브로드캐스트된다.
 *
 * 필드명은 JSON에서 snake_case로 나간다(room_id, sender_id, client_message_id, sent_at).
 * WebSocketConfig에서 ObjectMapper를 지정했기 때문이며, 지정하지 않으면 camelCase로 나가 REST와 어긋난다.
 */
@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class ChatEchoResponse {

    private Long roomId;
    private Long senderId;
    private String content;
    private String clientMessageId;
    private LocalDateTime sentAt;

    public static ChatEchoResponse of(Long roomId, Long senderId, String content, String clientMessageId) {
        return new ChatEchoResponse(roomId, senderId, content, clientMessageId, LocalDateTime.now());
    }
}
