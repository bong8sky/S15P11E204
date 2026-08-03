package com.helloworld.domain.chat.dto.response;

import com.helloworld.domain.chat.entity.ChatRoomCounterpart;
import com.helloworld.domain.chat.entity.ChatRoomSummary;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 대화 목록 한 행.
 *
 * 1:1 방은 상대가 1명이라 프론트가 그 사람의 닉네임·사진을 방 제목처럼 쓴다.
 * 그룹 방은 title과 참여자 목록을 함께 내린다.
 */
@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class ChatRoomSummaryResponse {

    private Long roomId;
    private String roomType;

    /** 그룹방 이름. DIRECT는 null이며 프론트가 상대 닉네임을 대신 쓴다 */
    private String title;

    /** 나를 제외한 참여자. DIRECT는 1명 */
    private List<Counterpart> counterparts;

    private LastMessage lastMessage;
    private int unreadCount;
    private Long lastReadMessageId;

    public static ChatRoomSummaryResponse of(ChatRoomSummary summary,
                                             List<ChatRoomCounterpart> counterparts,
                                             String deletedPlaceholder) {
        List<Counterpart> people = counterparts.stream()
                .map(c -> new Counterpart(c.getUserId(), c.getNickname(), c.getProfileImageUrl()))
                .toList();

        LastMessage last = null;
        if (summary.hasMessage()) {
            last = new LastMessage(
                    summary.getLastMessageId(),
                    summary.getLastSenderId(),
                    // 삭제된 메시지는 목록에서도 원문을 노출하지 않는다.
                    // 상세 조회만 가리고 목록은 그대로 두는 실수가 흔하다.
                    summary.isLastMessageDeleted() ? deletedPlaceholder : summary.getLastContent(),
                    summary.isLastMessageDeleted(),
                    summary.getLastSentAt());
        }

        return new ChatRoomSummaryResponse(
                summary.getRoomId(), summary.getRoomType(), summary.getTitle(),
                people, last, summary.getUnreadCount(), summary.getLastReadMessageId());
    }

    @Getter
    @AllArgsConstructor(access = AccessLevel.PRIVATE)
    public static class Counterpart {
        private Long userId;
        private String nickname;
        private String profileImageUrl;
    }

    /** 메시지가 아직 없는 방은 이 값이 null이다 */
    @Getter
    @AllArgsConstructor(access = AccessLevel.PRIVATE)
    public static class LastMessage {
        private Long messageId;
        private Long senderId;
        private String content;
        private Boolean isDeleted;
        private LocalDateTime sentAt;
    }
}
