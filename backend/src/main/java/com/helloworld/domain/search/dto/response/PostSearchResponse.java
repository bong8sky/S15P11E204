package com.helloworld.domain.search.dto.response;

import com.helloworld.domain.user.dto.response.UserSummaryResponse;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * 검색 결과의 게시물 1건 (POST·TECH_STACK 공용).
 *
 * <p>posts 테이블엔 title이 없어 {@code content_preview}(content 앞부분)를 제목/요약 대용으로 내려준다.
 * author는 users 조인 결과를 UserSummaryResponse로 중첩 매핑한다.
 */
@Getter
@Setter
@NoArgsConstructor
public class PostSearchResponse {

    private Long postId;
    private String postType;          // PROJECT / CARD_NEWS
    private String thumbnailUrl;
    private String contentPreview;    // content 앞부분(마크다운 원문 일부일 수 있음)
    private UserSummaryResponse author;
    private LocalDateTime createdAt;
}
