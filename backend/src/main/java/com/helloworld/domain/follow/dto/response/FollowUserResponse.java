package com.helloworld.domain.follow.dto.response;

import lombok.Builder;
import lombok.Getter;

/**
 * 팔로잉/팔로워 목록의 항목. Redis에서 얻은 id에 users 프로필과 뷰어 기준 팔로우 여부를 붙인 것.
 * JSON: { "user_id", "nickname", "profile_image_url", "is_following" }
 */
@Getter
@Builder
public class FollowUserResponse {

    private final Long userId;
    private final String nickname;
    private final String profileImageUrl;
    private final Boolean isFollowing;   // 뷰어(로그인 사용자) 기준 팔로우 여부

    public static FollowUserResponse of(Long userId, String nickname,
                                        String profileImageUrl, boolean isFollowing) {
        return FollowUserResponse.builder()
                .userId(userId)
                .nickname(nickname)
                .profileImageUrl(profileImageUrl)
                .isFollowing(isFollowing)
                .build();
    }
}
