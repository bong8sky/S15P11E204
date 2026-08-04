package com.helloworld.domain.post.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import org.springframework.util.StringUtils;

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

    /**
     * 카드뉴스 이미지 목록. <b>CARD_NEWS는 1장 이상 필수</b>, PROJECT는 쓰지 않는다.
     * (팀 확정: 카드뉴스는 1장이어도 되고 여러 장이어도 된다)
     */
    private List<String> imageUrls;

    /**
     * 유형별 필수값 교차 검증 — 카드뉴스는 이미지가 최소 1장 있어야 한다.
     *
     * <p>필드 하나만으로는 판단할 수 없어(다른 필드 값에 따라 필수 여부가 바뀜)
     * {@code @NotEmpty} 대신 {@code @AssertTrue}로 검증한다. 실패하면 다른 검증과 똑같이
     * {@code MethodArgumentNotValidException} → 400 {@code COMMON_INVALID_PARAM}으로 나간다.
     *
     * <p>이 검증이 없으면 <b>이미지 0장인 카드뉴스</b>가 만들어진다. 그러면 목록·그리드에서
     * 대표컷이 없는 빈 타일로 보이고, 사용자는 왜 비어 있는지 알 수 없다.
     * 빈 문자열만 담긴 경우도 이미지가 없는 것과 같으므로 함께 거른다.
     *
     * <p>{@code @JsonIgnore}: 이 메서드는 검증용이고 요청/응답 본문의 필드가 아니다.
     * 붙이지 않으면 Jackson이 {@code card_news_image_valid}라는 프로퍼티로 오해할 수 있다.
     */
    @JsonIgnore
    @AssertTrue(message = "카드뉴스는 이미지가 1장 이상 필요합니다.")
    public boolean isCardNewsImageValid() {
        if (!"CARD_NEWS".equals(postType)) {
            return true;
        }
        return imageUrls != null && imageUrls.stream().anyMatch(StringUtils::hasText);
    }
}
