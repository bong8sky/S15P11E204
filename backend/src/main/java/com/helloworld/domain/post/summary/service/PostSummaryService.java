package com.helloworld.domain.post.summary.service;

import com.helloworld.domain.post.summary.client.GithubRepoClient;
import com.helloworld.domain.post.summary.client.GithubRepoClient.RepoRef;
import com.helloworld.domain.post.summary.client.OpenAiClient;
import com.helloworld.domain.post.summary.entity.RepoSummary;
import com.helloworld.domain.post.summary.dto.response.GithubRepoResponse;
import com.helloworld.domain.post.summary.support.RepoSummaryCache;
import com.helloworld.domain.user.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * GitHub 저장소의 README를 읽어 프로젝트 요약을 만든다.
 *
 * <p><b>언제 호출되나</b> — 게시물 작성 폼에서 저장소를 고르는 순간이다
 * ({@code POST /api/posts/ai-summary/preview}). 작성자는 결과를 화면에서 바로 보고,
 * 게시물을 저장할 때 그 요약이 함께 전송돼 그대로 기록된다.
 *
 * <p><b>왜 동기인가</b> — 예전에는 게시물 저장 뒤 비동기로 만들었는데, 그러면 요약이
 * 몇 초 늦게 도착해서 화면에 "만드는 중 / 없음 / 실패"라는 상태를 따로 표시해야 했다.
 * 저장소를 고르는 시점은 사용자가 <b>이미 무언가를 기다리는 자리</b>라 스피너가 자연스럽고,
 * 상태 관리·재시도·전용 스레드 풀이 전부 필요 없어진다.
 *
 * <p><b>README가 없으면 아무것도 만들지 않는다.</b> 예전에는 언어 통계만으로 최소 요약을
 * 만들었지만, 그러면 한 줄 소개도 기능 설명도 없이 언어 목록만 덩그러니 남는다.
 * 그건 요약이라기보다 빈 껍데기라 화면에서 빼는 편이 낫다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PostSummaryService {

    /**
     * 이 길이(공백 제외) 미만이면 README가 없는 것으로 취급한다.
     *
     * <p>{@code # 프로젝트명} 한 줄만 있는 저장소가 흔하다. 그런 README를 LLM에 보내면
     * 토큰만 쓰고 결과는 저장소 이름을 되풀이하는 수준이다.
     */
    private static final int MIN_README_LENGTH = 200;

    /**
     * 기술스택에 넣을 언어 개수 상한.
     *
     * <p>저장소에는 설정 파일 때문에 잡히는 언어(Dockerfile, Batchfile, Shell 등)가 섞여 있다.
     * 바이트 내림차순으로 잘라내면 그런 것들이 자연히 뒤로 밀린다.
     */
    private static final int MAX_LANGUAGES = 5;

    /** 저장소 목록 상한. 화면에서 스크롤로 고르는 용도라 이 정도면 충분하다. */
    private static final int MAX_REPOS = 50;

    private final GithubRepoClient githubRepoClient;
    private final OpenAiClient openAiClient;
    private final RepoSummaryCache cache;
    private final UserService userService;

    /**
     * 저장소 URL → 프로젝트 요약.
     *
     * @return 다음 경우에는 비어 있다. 모두 오류가 아니라 <b>정상적인 결과</b>다.
     *         <ul>
     *           <li>GitHub 주소가 아니거나 형식이 잘못됨</li>
     *           <li>저장소가 없거나 비공개라 읽을 수 없음</li>
     *           <li>README가 없거나 {@value #MIN_README_LENGTH}자 미만</li>
     *           <li>LLM 호출 실패</li>
     *         </ul>
     */
    public Optional<RepoSummary> summarize(Long userId, String githubUrl) {
        Optional<RepoRef> parsed = GithubRepoClient.parseRepoRef(githubUrl);
        if (parsed.isEmpty()) {
            log.info("프로젝트 요약 - GitHub 주소로 읽을 수 없습니다. url={}", githubUrl);
            return Optional.empty();
        }
        RepoRef ref = parsed.get();

        String readme = githubRepoClient.fetchReadme(ref).orElse("");
        int length = readme.replaceAll("\\s", "").length();

        if (length < MIN_README_LENGTH) {
            // README를 못 읽은 것과 너무 짧은 것을 굳이 나누지 않는다. 결론이 같기 때문이다.
            // 다만 길이를 로그에 남겨야 "왜 요약이 안 나왔는지"를 사람이 판단할 수 있다.
            log.info("프로젝트 요약 - README가 부족해 만들지 않습니다. repo={}, 공백 제외 {}자",
                    ref.fullName(), length);
            return Optional.empty();
        }

        List<String> languages = topLanguages(githubRepoClient.fetchLanguages(ref));

        Optional<RepoSummary> summary = openAiClient.summarize(ref.fullName(), readme, languages)
                .map(s -> new RepoSummary(
                        s.oneLiner(),
                        s.purpose(),
                        s.safeKeyFeatures(),
                        mergeTechStacks(languages, s.safeTechStacks()),
                        s.safeHighlights(),
                        LocalDateTime.now(),
                        openAiClient.getModel()));

        // 게시물 저장 시점에 서버가 다시 꺼내 쓴다. 프론트가 돌려보낼 필요가 없어진다.
        summary.ifPresent(v -> cache.put(userId, ref.fullName(), v));
        return summary;
    }

    /**
     * 언어별 바이트 → 코드량이 많은 순 언어명.
     *
     * <p>비율을 계산하지 않는 이유: 요약의 {@code tech_stacks}는 <b>이름 목록</b>이라
     * 화면에 퍼센트가 나가지 않는다.
     */
    private static List<String> topLanguages(Map<String, Long> languageBytes) {
        return languageBytes.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .map(Map.Entry::getKey)
                .limit(MAX_LANGUAGES)
                .toList();
    }

    /**
     * 확인된 언어를 앞에 두고, 모델이 찾아낸 라이브러리를 뒤에 붙인다.
     *
     * <p>언어가 먼저인 이유는 그쪽이 <b>실제 코드에서 집계된 사실</b>이기 때문이다.
     * 모델이 같은 언어를 다시 언급하면 중복되므로 {@link LinkedHashSet}으로 걸러낸다.
     */
    private static List<String> mergeTechStacks(List<String> languages, List<String> fromLlm) {
        LinkedHashSet<String> merged = new LinkedHashSet<>(languages);
        merged.addAll(fromLlm);
        return new ArrayList<>(merged);
    }

    /**
     * 게시물 저장 시점에 쓸 요약을 캐시에서 꺼낸다.
     *
     * <p>여기서 <b>다시 만들지 않는다.</b> 만들면 게시물 작성이 5~15초 멈추고 비용도
     * 한 번 더 든다. 캐시가 만료됐다면 요약 없이 저장하는 편이 낫다 — 요약은
     * 게시물의 부가 정보다.
     *
     * @return 미리보기를 거치지 않았거나 TTL이 지났으면 비어 있음
     */
    public Optional<RepoSummary> findCached(Long userId, String githubUrl) {
        return GithubRepoClient.parseRepoRef(githubUrl)
                .flatMap(ref -> cache.get(userId, ref.fullName()));
    }

    /**
     * 작성 폼의 저장소 선택 목록.
     *
     * <p>프로필에 등록된 GitHub 사용자명으로 <b>공개 저장소</b>를 조회한다.
     * 사용자별 OAuth 토큰이 없어도 되는 대신 비공개 저장소는 나오지 않는데,
     * 요약도 공개 저장소만 만들 수 있으므로 목록과 결과가 어긋나지 않는다.
     *
     * @return GitHub 사용자명을 등록하지 않았거나 조회에 실패하면 빈 목록.
     *         오류가 아니라 <b>정상적인 상태</b>다 — 화면은 "연동된 저장소가 없습니다"를 보여준다.
     */
    public List<GithubRepoResponse> listRepos(Long userId) {
        Optional<String> username = userService.findGithubUsername(userId);
        if (username.isEmpty()) {
            log.info("저장소 목록 - GitHub 사용자명이 등록되지 않았습니다. userId={}", userId);
            return List.of();
        }
        return githubRepoClient.fetchUserRepos(username.get(), MAX_REPOS).stream()
                .map(r -> GithubRepoResponse.builder()
                        .repoId((Long) r.get("id"))
                        .name((String) r.get("name"))
                        .fullName((String) r.get("fullName"))
                        .htmlUrl((String) r.get("htmlUrl"))
                        .description((String) r.get("description"))
                        .language((String) r.get("language"))
                        .updatedAt((String) r.get("pushedAt"))
                        .build())
                .toList();
    }
}
