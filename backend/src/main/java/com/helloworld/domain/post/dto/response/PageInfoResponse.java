package com.helloworld.domain.post.dto.response;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/**
 * 커서 페이지네이션 정보. JSON: { "next_cursor": 153, "has_next": true }
 * next_cursor = 다음 요청 cursor로 보낼 마지막 post_id. 다음 페이지가 없으면 null.
 */
@Getter
@RequiredArgsConstructor(staticName = "of")
public class PageInfoResponse {

    private final Long nextCursor;
    private final Boolean hasNext;
}
