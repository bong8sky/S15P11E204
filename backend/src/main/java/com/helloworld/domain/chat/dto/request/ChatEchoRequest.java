package com.helloworld.domain.chat.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * WebSocket 연결 점검용 에코 요청.
 *
 * 2단계(연결·인증·라우팅 검증) 전용이며 DB에 저장하지 않는다.
 * 실제 메시지 전송({@code /app/chat/rooms/{roomId}/messages})은 3단계에서 추가한다.
 */
@Getter
@NoArgsConstructor
public class ChatEchoRequest {

    /** 메시지 본문. 최대 길이는 팀 확정값 1000자 (기능명세서 기준). */
    @NotBlank(message = "내용을 입력해야 합니다.")
    @Size(max = 1000, message = "메시지는 1000자를 넘을 수 없습니다.")
    private String content;

    /**
     * 클라이언트가 만든 메시지 식별자. 중복 전송 판별과 낙관적 UI(먼저 그려놓고 서버 응답으로 확정)에 쓴다.
     * 2단계에서는 그대로 되돌려주기만 하고, 3단계에서 멱등 처리 키로 사용한다.
     */
    private String clientMessageId;
}
