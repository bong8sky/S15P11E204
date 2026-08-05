package com.helloworld.domain.post.dto.response;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 메인 피드 목록의 각 게시물 항목.
 *
 * <p>매핑 출처가 셋이라 조회 후 Service가 조합한다:
 * <ul>
 *   <li>post_id/post_type/content/comment_count/created_at/thumbnail_url/author : posts+users 조인(MyBatis resultMap).
 *       thumbnail_url이 없으면(주로 CARD_NEWS) 첫 IMAGE 미디어로 COALESCE 폴백</li>
 *   <li>tech_stacks : post_tags→tags 배치 조회로 채움</li>
 *   <li>like_count/is_liked : Redis 정본(post:like:*) 배치 조회로 채움</li>
 * </ul>
 *
 * <p>{@code isLiked}는 primitive boolean이 아닌 Boolean 래퍼 — JSON 키를 is_liked로 내보내기 위함.
 */
@Getter
@Setter
@NoArgsConstructor
public class FeedItemResponse {

    private Long postId;
    private String postType;          // PROJECT / CARD_NEWS
    private PostAuthorResponse author;
    private String content;
    private String thumbnailUrl;      // posts.thumbnail_url (CARD_NEWS 등 null이면 첫 IMAGE 미디어로 폴백)
    private List<String> techStacks;  // post_tags→tags 태그명 목록
    private Long likeCount;
    private Integer commentCount;
    private Boolean isLiked;
    private LocalDateTime createdAt;
}
