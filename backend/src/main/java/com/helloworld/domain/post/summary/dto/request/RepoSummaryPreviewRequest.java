package com.helloworld.domain.post.summary.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * 프로젝트 요약 미리보기 요청 (POST /api/posts/ai-summary/preview).
 *
 * <p>JSON은 프로젝트 규약대로 snake_case로 들어온다({@code github_url}).
 */
@Getter
@Setter
@NoArgsConstructor
public class RepoSummaryPreviewRequest {

    /**
     * GitHub 저장소 주소.
     *
     * <p>형식 검증은 여기서 하지 않는다. {@code https://github.com/{owner}/{repo}} 를
     * 정규식으로 막으면 {@code .git} 접미사나 하위 경로가 붙은 흔한 형태까지 걸러버린다.
     * 파싱은 클라이언트가 관대하게 처리하고, 읽을 수 없으면 "요약 없음"으로 흘려보낸다.
     */
    @NotBlank(message = "GitHub 저장소 주소는 필수입니다.")
    private String githubUrl;
}
