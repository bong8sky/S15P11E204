package com.helloworld.domain.post.dto.response;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * 게시물 상세의 작성자 정보. 목록(FeedAuthorResponse)과 달리 is_following까지 포함한다.
 * JSON: { "user_id", "nickname", "profile_image_url", "is_following" }
 * (user_id/nickname/profile_image_url은 users 조인, is_following은 Service가 팔로우 정본에서 채움)
 */
@Getter
@Setter
@NoArgsConstructor
public class PostDetailAuthorResponse {

    private Long userId;
    private String nickname;
    private String profileImageUrl;
    private Boolean isFollowing;
}
