package com.helloworld.domain.search.mapper;

import com.helloworld.domain.search.dto.response.RecentSearchResponse;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 검색 DB 접근 (MyBatis). SQL은 resources/mapper/search/SearchMapper.xml 에 작성.
 * namespace가 이 인터페이스 FQCN과 일치해야 한다.
 */
@Mapper
public interface SearchMapper {

    /** 특정 유저의 최근 검색어를 최신순으로 limit개 조회 */
    List<RecentSearchResponse> selectRecentByUser(@Param("userId") Long userId,
                                                  @Param("limit") int limit);

    /** 검색 기록의 소유자 user_id (없으면 null) — 삭제 전 존재·소유 확인용 */
    Long selectOwnerId(@Param("searchId") Long searchId);

    /** 검색 기록 1건 삭제 (user_id로 스코프 — 소유자 것만 삭제, 방어 심화) */
    int deleteById(@Param("searchId") Long searchId, @Param("userId") Long userId);

    /** 특정 유저의 전체 검색 기록 삭제 */
    int deleteAllByUser(@Param("userId") Long userId);
}
