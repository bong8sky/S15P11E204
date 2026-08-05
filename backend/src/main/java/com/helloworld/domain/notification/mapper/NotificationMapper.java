package com.helloworld.domain.notification.mapper;

import com.helloworld.domain.notification.dto.response.NotificationResponse;
import com.helloworld.domain.notification.entity.Notification;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 알림 DB 접근 (MyBatis). SQL은 resources/mapper/notification/NotificationMapper.xml.
 */
@Mapper
public interface NotificationMapper {

    /**
     * 알림 생성. <b>같은 알림이 이미 있으면 만들지 않는다.</b>
     *
     * <p>중복을 막는 이유: 좋아요·팔로우는 토글이라 취소하고 다시 누를 수 있다. 그때마다 알림이
     * 쌓이면 목록이 같은 사람의 같은 알림으로 도배된다. "A가 내 글에 좋아요"는 몇 번 눌렀든
     * 한 줄이면 된다.
     *
     * @return 실제로 생성된 행 수(0이면 이미 있어서 건너뜀). 호출자는 이 값으로 실시간 push 여부를 정한다
     */
    int insertIfAbsent(Notification notification);

    /**
     * 알림 목록 (최신순 커서 페이지네이션).
     *
     * <p>actor의 닉네임·프로필 이미지를 JOIN으로 함께 가져온다 — 목록마다 사용자 조회를 따로 하면
     * N+1이 된다. 화면에 "누가" 했는지가 알림의 핵심이라 이 조인은 항상 필요하다.
     *
     * @param unreadOnly true면 안 읽은 것만 (화면의 "읽지 않음" 버튼)
     * @param cursor     이 값보다 작은 notification_id (없으면 처음부터)
     */
    List<NotificationResponse> selectByRecipient(@Param("recipientId") Long recipientId,
                                                 @Param("unreadOnly") boolean unreadOnly,
                                                 @Param("cursor") Long cursor,
                                                 @Param("limit") int limit);

    /** 안 읽은 알림 수 (뱃지용) */
    int countUnread(@Param("recipientId") Long recipientId);

    /**
     * 읽음 처리. <b>recipient_id 조건을 함께 두는 것이 권한 검사다</b> —
     * 남의 알림 id를 넣어도 조건에 걸려 0행이 되고, 조회를 한 번 더 하지 않아도 된다.
     *
     * @return 변경된 행 수. 0이면 없는 알림이거나 남의 알림이다
     */
    int markAsRead(@Param("notificationId") Long notificationId,
                   @Param("recipientId") Long recipientId);
}
