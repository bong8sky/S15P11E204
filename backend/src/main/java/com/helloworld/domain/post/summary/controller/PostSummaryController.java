package com.helloworld.domain.post.summary.controller;

import com.helloworld.domain.post.summary.dto.request.RepoSummaryPreviewRequest;
import com.helloworld.domain.post.summary.dto.response.GithubRepoResponse;
import com.helloworld.domain.post.summary.entity.RepoSummary;
import com.helloworld.domain.post.summary.service.PostSummaryService;
import com.helloworld.global.common.ApiResponse;
import com.helloworld.global.security.LoginUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 게시물 작성 폼의 프로젝트 요약 미리보기.
 *
 * <p>작성자가 저장소를 고르면 프론트가 이 API를 부르고, 돌아온 요약을 폼 아래에 바로 보여준다.
 * <b>그 값을 프론트가 들고 있을 필요는 없다</b> — 서버가 같은 요약을 캐시에 넣어두고,
 * 게시물을 저장할 때 직접 꺼내 쓴다({@code RepoSummaryCache}).
 *
 * <p>사용자가 고칠 수 없는 값을 프론트가 받아뒀다가 되돌려보내는 건 의미 없는 왕복이고,
 * 그 과정에서 조작 가능성만 생긴다. 서버가 들고 있으면 둘 다 사라진다.
 *
 * <p><b>왜 게시물 저장 시 다시 만들지 않나</b> — 같은 저장소로 LLM을 두 번 부르면 비용이
 * 두 배가 되고, 두 번의 결과가 달라서 <b>사용자가 본 요약과 저장된 요약이 어긋난다.</b>
 */
@Slf4j
@RestController
@RequiredArgsConstructor
public class PostSummaryController {

    private final PostSummaryService postSummaryService;

    /**
     * 저장소 URL로 요약을 만들어 돌려준다. <b>저장하지 않는다.</b>
     *
     * <p>URL 규약(CLAUDE.md)은 동사를 피하지만, 이건 자원을 만드는 게 아니라
     * "미리 계산해 보여주는" 동작이라 이름에 목적이 드러나는 편이 낫다.
     *
     * <p>요약을 만들지 못해도 <b>오류가 아니다.</b> README가 없는 저장소는 흔하고,
     * 그때는 화면이 요약 영역을 접기만 하면 된다. 그래서 200 + {@code data: null} 로 응답한다.
     * 404를 주면 프론트가 오류 처리 분기를 만들어야 하는데, 오류가 아닌 것을 오류로 다루게 된다.
     *
     * <p><b>응답이 5~15초 걸린다.</b> GitHub 왕복 2회 + LLM 호출이라 그렇다.
     * 프론트는 반드시 로딩 표시를 두어야 하고, 중복 클릭을 막아야 한다.
     */
    @PostMapping("/api/posts/ai-summary/preview")
    public ResponseEntity<ApiResponse<RepoSummary>> preview(
            @LoginUserId Long userId,
            @Valid @RequestBody RepoSummaryPreviewRequest request) {

        RepoSummary summary = postSummaryService.summarize(userId, request.getGithubUrl()).orElse(null);

        log.info("프로젝트 요약 미리보기 - userId={}, url={}, 결과={}",
                userId, request.getGithubUrl(), summary == null ? "없음" : "생성");

        return ResponseEntity.ok(ApiResponse.success(summary));
    }

    /**
     * 작성 폼의 저장소 선택 목록.
     *
     * <p>프로필에 등록한 GitHub 사용자명의 <b>공개 저장소</b>를 최근 푸시 순으로 돌려준다.
     * 포크는 제외한다 — 남의 코드를 자기 프로젝트로 올릴 일은 없다.
     *
     * <p>사용자명을 등록하지 않았으면 <b>빈 목록</b>이다. 오류가 아니라 정상적인 상태이고,
     * 화면은 "연동된 저장소가 없습니다"를 보여주면 된다.
     */
    @GetMapping("/api/github/repos")
    public ResponseEntity<ApiResponse<GithubRepoResponse.ListResponse>> listRepos(
            @LoginUserId Long userId) {

        List<GithubRepoResponse> repos = postSummaryService.listRepos(userId);
        log.info("저장소 목록 조회 - userId={}, {}건", userId, repos.size());

        return ResponseEntity.ok(ApiResponse.success(
                GithubRepoResponse.ListResponse.builder().repos(repos).build()));
    }
}
