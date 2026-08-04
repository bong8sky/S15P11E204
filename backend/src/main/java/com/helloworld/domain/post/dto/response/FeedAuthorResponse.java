package com.helloworld.domain.post.dto.response;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * 피드 항목의 작성자 요약. MyBatis <association>으로 users 조인 결과를 매핑한다.
 * JSON: { "user_id": ..., "nickname": ..., "profile_image_url": ... }
 * (명세 예시는 username이지만 ERD·상세 조회 API와 통일해 nickname 사용 — 팀 결정 2026-08-04)
 */
@Getter
@Setter
@NoArgsConstructor
public class FeedAuthorResponse {

    private Long userId;
    private String nickname;
    private String profileImageUrl;
}
