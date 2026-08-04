package com.helloworld.domain.post.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 게시물 상세 조회 응답 (GET /api/posts/{postId}).
 *
 * <p>매핑 출처가 여럿이라 조회 후 Service가 조합한다:
 * <ul>
 *   <li>posts+users 조인(resultMap): post_id/post_type/content/썸네일/github/deploy/summary/comment_count/view_count/author</li>
 *   <li>tech_stacks : post_tags→tags 조회로 채움</li>
 *   <li>image_urls : post_medias 조회로 채움</li>
 *   <li>like_count/is_liked : Redis 정본(post:like:*) 조회로 채움</li>
 *   <li>author.is_following : 팔로우 정본에서 채움</li>
 * </ul>
 * deploy_url=project_link, summary=ai_summary 로 매핑한다. 조회 시 view_count를 1 증가시킨다.
 */
@Getter
@Setter
@NoArgsConstructor
public class PostDetailResponse {

    private Long postId;
    private String postType;
    private PostDetailAuthorResponse author;
    private String thumbnailUrl;
    private String content;
    private String githubUrl;
    private String deployUrl;
    private String summary;
    private List<String> techStacks;
    private List<String> imageUrls;
    private Long likeCount;
    private Integer commentCount;
    private Integer viewCount;
    private Boolean isLiked;
    private LocalDateTime createdAt;

    /** 접근 제어용(비공개 글은 작성자만 열람) — 응답에는 노출하지 않는다. */
    @JsonIgnore
    private Boolean isPublic;
}
