package com.helloworld.domain.chat.controller;

import com.helloworld.domain.chat.dto.request.ChatRoomCreateRequest;
import com.helloworld.domain.chat.dto.response.ChatRoomCreateResponse;
import com.helloworld.domain.chat.service.ChatRoomService;
import com.helloworld.global.common.ApiResponse;
import com.helloworld.global.security.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 채팅방 API. HTTP 요청/응답만 담당한다.
 * - 현재 로그인 사용자(@LoginUserId)를 개설자·참여자로 넣는다.
 */
@RestController
@RequestMapping("/api/chat/rooms")   // 리소스 복수형, /api/ 접두어(버전 없음)
@RequiredArgsConstructor
public class ChatRoomController {

    private final ChatRoomService chatRoomService;

    /**
     * 채팅방 생성/재사용.
     * 같은 상대와 이미 대화한 이력이 있으면 기존 방을 돌려준다(is_new=false).
     * 200을 쓰는 이유: 새로 만들어질 수도, 기존 것을 돌려줄 수도 있어 201로 단정할 수 없다.
     */
    @PostMapping
    public ResponseEntity<ApiResponse<ChatRoomCreateResponse>> createOrGetRoom(
            @LoginUserId Long userId,
            @Valid @RequestBody ChatRoomCreateRequest request) {
        ChatRoomCreateResponse data = chatRoomService.createOrGetRoom(userId, request);
        return ResponseEntity.ok(ApiResponse.success("채팅방이 준비되었습니다.", data));
    }
}
