package com.helloworld.domain.post.summary.dto.response;

import com.helloworld.domain.post.summary.entity.RepoSummary;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

/**
 * 저장소 분석 응답 (POST /api/posts/analyze).
 *
 * <p>작성 폼에서 저장소를 고른 직후 부른다. 한 번의 응답으로 두 가지를 준다.
 * <ul>
 *   <li>{@link #techStacks} — 기술스택 태그를 자동 입력한다</li>
 *   <li>{@link #summary} — <b>AI 요약 패널</b>을 폼 아래에 바로 그린다</li>
 * </ul>
 *
 * <p><b>README 원문도, 본문 초안도 돌려주지 않는다.</b> 요약 패널이 프로젝트 설명을
 * 이미 담고 있어서, 본문까지 자동으로 채우면 한 화면에서 같은 이야기를 두 번 읽게 된다.
 * 본문은 작성자가 하고 싶은 말을 쓰는 자리로 비워 둔다.
 *
 * <p><b>왜 하나로 합쳤나</b> — 둘 다 "저장소를 고른 순간" 필요한 값이고, 재료(README·언어 통계)도
 * 같다. 나눠 두면 프론트가 두 번 부르고 GitHub도 두 번 왕복한다.
 */
@Getter
@Builder
public class AnalyzeProjectResponse {

    /**
     * 기술스택 태그. 확인된 언어(GitHub 집계)를 앞에 두고, README에서 찾은 라이브러리를 뒤에 붙인다.
     *
     * <p>요약을 만들지 못했으면 언어만 담긴다 — 언어는 추론이 아니라 실제 파일에서 나온 값이라
     * LLM 없이도 확실하다.
     */
    private List<String> techStacks;

    /**
     * AI 요약. 화면의 요약 패널이 이 값을 그린다.
     *
     * <p>만들지 못하면 <b>null이고 응답에서 키가 빠진다</b>(전역 {@code non_null} 직렬화).
     * README가 없거나 너무 짧은 저장소, LLM 실패가 여기 해당한다.
     * 오류가 아니므로 화면은 요약 영역만 접으면 된다.
     */
    private RepoSummary summary;
}
