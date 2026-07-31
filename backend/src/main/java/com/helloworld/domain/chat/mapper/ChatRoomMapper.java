package com.helloworld.domain.chat.mapper;

import com.helloworld.domain.chat.entity.DmRoom;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 채팅방 DB 접근 (MyBatis). SQL은 resources/mapper/chat/ChatRoomMapper.xml 에 작성.
 * 방(dm_rooms)과 참여자(dm_members) 등록을 담당한다. 메시지는 별도 매퍼에서 다룬다.
 */
@Mapper
public interface ChatRoomMapper {

    /** pair_key로 기존 DIRECT 방 조회 (없으면 null) */
    Long selectRoomIdByPairKey(@Param("pairKey") String pairKey);

    /** 방 생성. 생성된 room_id는 파라미터 객체(roomId)에 채워진다. */
    int insertRoom(DmRoom room);

    /** 참여자 일괄 등록. 개설자는 OWNER, 나머지는 MEMBER. */
    int insertMembers(@Param("roomId") Long roomId,
                      @Param("ownerId") Long ownerId,
                      @Param("userIds") List<Long> userIds);

    /** 전달된 user_id 중 실제 존재하는 개수 (FK 오류 전 유효성 검증용) */
    int countExistingUserIds(@Param("userIds") List<Long> userIds);
}
