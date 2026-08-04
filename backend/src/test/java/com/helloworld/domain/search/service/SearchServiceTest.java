package com.helloworld.domain.search.service;

import com.helloworld.domain.search.dto.response.RecentSearchResponse;
import com.helloworld.domain.search.mapper.SearchMapper;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * SearchService 최근 검색어 조회·삭제 단위 테스트. SearchMapper는 목으로 대체한다.
 */
@ExtendWith(MockitoExtension.class)
class SearchServiceTest {

    private static final Long ME = 1L;
    private static final Long SEARCH_ID = 100L;

    @Mock
    private SearchMapper searchMapper;

    @InjectMocks
    private SearchService searchService;

    @Test
    @DisplayName("최근 검색어: limit이 상한(20)을 넘으면 20으로 보정해 조회한다")
    void getRecentClampsUpperLimit() {
        given(searchMapper.selectRecentByUser(ME, 20)).willReturn(List.of());

        searchService.getRecentSearches(ME, 100);

        verify(searchMapper).selectRecentByUser(ME, 20);
    }

    @Test
    @DisplayName("최근 검색어: limit이 0 이하이면 1로 보정한다")
    void getRecentClampsLowerLimit() {
        given(searchMapper.selectRecentByUser(ME, 1)).willReturn(List.of());

        searchService.getRecentSearches(ME, 0);

        verify(searchMapper).selectRecentByUser(ME, 1);
    }

    @Test
    @DisplayName("최근 검색어: 매퍼가 돌려준 목록을 그대로 반환한다")
    void getRecentReturnsMapperResult() {
        RecentSearchResponse row = new RecentSearchResponse();
        row.setSearchId(5L);
        row.setKeyword("React");
        row.setSearchType("TECH_STACK");
        given(searchMapper.selectRecentByUser(ME, 10)).willReturn(List.of(row));

        List<RecentSearchResponse> result = searchService.getRecentSearches(ME, 10);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getKeyword()).isEqualTo("React");
        assertThat(result.get(0).getSearchType()).isEqualTo("TECH_STACK");
    }

    @Test
    @DisplayName("삭제: 없는 기록이면 SEARCH_HISTORY_NOT_FOUND, 삭제는 하지 않는다")
    void deleteNotFound() {
        given(searchMapper.selectOwnerId(SEARCH_ID)).willReturn(null);

        assertThatThrownBy(() -> searchService.deleteRecentSearch(ME, SEARCH_ID))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.SEARCH_HISTORY_NOT_FOUND);

        verify(searchMapper, never()).deleteById(anyLong(), anyLong());
    }

    @Test
    @DisplayName("삭제: 본인 기록이 아니면 SEARCH_HISTORY_FORBIDDEN, 삭제는 하지 않는다")
    void deleteForbidden() {
        given(searchMapper.selectOwnerId(SEARCH_ID)).willReturn(999L); // 남의 기록

        assertThatThrownBy(() -> searchService.deleteRecentSearch(ME, SEARCH_ID))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.SEARCH_HISTORY_FORBIDDEN);

        verify(searchMapper, never()).deleteById(anyLong(), anyLong());
    }

    @Test
    @DisplayName("삭제: 본인 기록이면 삭제한다")
    void deleteSuccess() {
        given(searchMapper.selectOwnerId(SEARCH_ID)).willReturn(ME);
        given(searchMapper.deleteById(SEARCH_ID, ME)).willReturn(1);

        searchService.deleteRecentSearch(ME, SEARCH_ID);

        verify(searchMapper).deleteById(SEARCH_ID, ME);
    }

    @Test
    @DisplayName("전체 삭제: 유저의 전체 기록 삭제를 호출한다")
    void deleteAll() {
        searchService.deleteAllRecentSearches(ME);

        verify(searchMapper).deleteAllByUser(ME);
    }
}
