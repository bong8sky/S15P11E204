package com.helloworld.domain.search.service;

import com.helloworld.domain.search.dto.response.RecentSearchResponse;
import com.helloworld.domain.search.mapper.SearchMapper;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 검색 비즈니스 로직 (서비스 계층). 트랜잭션 경계는 이 계층에만 둔다.
 * 최근 검색어(search_histories) 조회·삭제를 담당한다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SearchService {

    /** 최근 검색어 반환 개수 상한 (과대 요청 방지). */
    private static final int MAX_RECENT_LIMIT = 20;

    private final SearchMapper searchMapper;

    /**
     * 최근 검색어 최신순 조회.
     *
     * @param userId 로그인 사용자 id (인증 필수)
     * @param limit  요청 개수 ([1, MAX_RECENT_LIMIT]로 보정)
     */
    @Transactional(readOnly = true)
    public List<RecentSearchResponse> getRecentSearches(Long userId, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), MAX_RECENT_LIMIT);
        return searchMapper.selectRecentByUser(userId, safeLimit);
    }

    /**
     * 최근 검색어 1건 삭제. 없으면 404, 본인 것이 아니면 403.
     *
     * @param userId   로그인 사용자 id
     * @param searchId 삭제할 검색 기록 id
     */
    @Transactional
    public void deleteRecentSearch(Long userId, Long searchId) {
        Long ownerId = searchMapper.selectOwnerId(searchId);
        if (ownerId == null) {
            throw new BusinessException(ErrorCode.SEARCH_HISTORY_NOT_FOUND);
        }
        if (!ownerId.equals(userId)) {
            throw new BusinessException(ErrorCode.SEARCH_HISTORY_FORBIDDEN);
        }
        // user_id로 스코프해 소유자 것만 삭제(방어 심화). 소유 확인 직후라 보통 1행,
        // 0행이면 확인~삭제 사이 동시 삭제된 경쟁 상황 → 멱등이라 성공 처리하되 흔적을 남긴다.
        int deleted = searchMapper.deleteById(searchId, userId);
        if (deleted == 0) {
            log.warn("검색 기록 삭제 0행 (경쟁 삭제 추정): searchId={}, userId={}", searchId, userId);
        }
    }

    /** 로그인 사용자의 검색 기록 전체 삭제. */
    @Transactional
    public void deleteAllRecentSearches(Long userId) {
        searchMapper.deleteAllByUser(userId);
    }
}
