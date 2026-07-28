package com.helloworld.domain.post.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;

import java.util.List;

/**
 * 게시물 생성 요청. 검증은 @Valid로 Controller에서 트리거.
 * JSON은 snake_case로 들어온다(post_type, thumbnail_url ...). Jackson 전역 설정으로 매핑.
 *
 * 필드 매핑(요청 → DB):
 *  - deploy_url → posts.project_link
 *  - summary    → posts.ai_summary
 *  - tech_stacks → tags + post_tags
 *  - image_urls  → post_medias(media_type=IMAGE)
 */
@Getter
public class PostCreateRequest {

    @NotBlank(message = "게시물 유형은 필수입니다.")
    @Pattern(regexp = "PROJECT|CARD_NEWS", message = "게시물 유형은 PROJECT 또는 CARD_NEWS만 가능합니다.")
    private String postType;

    @NotBlank(message = "내용은 필수입니다.")
    private String content;

    private String thumbnailUrl;     // 프로젝트 썸네일 (선택)
    private String githubUrl;        // GitHub Repository URL (선택)
    private String deployUrl;        // 배포 URL → project_link (선택)
    private String summary;          // 프로젝트 요약 → ai_summary (선택)

    private List<String> techStacks; // 기술 스택 (선택)
    private List<String> imageUrls;  // 카드뉴스 이미지 목록 (선택)
}
