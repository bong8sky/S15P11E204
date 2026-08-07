package com.helloworld.domain.post.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.helloworld.domain.post.summary.entity.RepoSummary;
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
    private PostAuthorResponse author;
    private String thumbnailUrl;
    private String content;
    private String githubUrl;
    private String deployUrl;

    /**
     * {@code posts.ai_summary} 원문. MyBatis가 채우고, Service가 파싱해
     * {@link #summary}로 옮긴 뒤 응답에서는 감춘다.
     *
     * <p>이 필드가 따로 있는 이유: 컬럼에는 JSON <b>문자열</b>이 들어 있어서
     * 구조화 타입으로 바로 매핑되지 않는다. 그렇다고 매퍼 XML에 타입 핸들러를 붙이면
     * 변환 위치가 흩어져 "어디서 바뀌는지" 안 보이게 된다.
     */
    @JsonIgnore
    private String aiSummary;

    /**
     * 프로젝트 요약. 없으면 키 자체가 빠진다(전역 {@code non_null} 직렬화).
     *
     * <p>이 기능 이전에는 같은 컬럼에 사용자가 쓴 <b>평문</b>이 들어갔다. 그 값들은
     * JSON이 아니라 파싱에 실패하는데, 데이터가 깨진 게 아니라 형식이 바뀌기 전의
     * 정상 데이터다. 그래서 실패하면 null로 두고 프론트가 패널을 숨긴다.
     */
    private RepoSummary summary;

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
