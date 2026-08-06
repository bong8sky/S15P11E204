package com.helloworld.domain.post.service;

import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;

/**
 * 메인 피드(팔로우 상단 고정) 커서. 정렬 키 (is_pinned, created_at, post_id) 세 값을 담는다.
 *
 * <p>클라이언트에는 <b>불투명 base64 토큰</b>으로 내려간다 — 프론트는 내용을 해석하지 않고
 * 받은 문자열을 다음 요청에 그대로 되돌려주기만 하면 된다. 그래서 나중에 커서에 값을 더 넣거나
 * 정렬을 바꿔도 프론트 계약(문자열)은 그대로다.
 *
 * <p>내부 표현은 {@code "{0|1}|{createdAt ISO}|{postId}"}를 base64url로 인코딩한 값이다.
 */
record FeedCursor(boolean pinned, LocalDateTime createdAt, long postId) {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
    private static final String DELIM = "|";

    /** 커서를 불투명 base64url 토큰으로 인코딩한다. */
    static String encode(FeedCursor cursor) {
        String raw = (cursor.pinned ? "1" : "0") + DELIM + cursor.createdAt.format(FMT) + DELIM + cursor.postId;
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * 토큰을 커서로 디코딩한다. 널·빈값이면 null(첫 페이지), 형식이 깨졌으면 COMMON_INVALID_PARAM(400).
     */
    static FeedCursor decodeOrNull(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        try {
            String raw = new String(Base64.getUrlDecoder().decode(token), StandardCharsets.UTF_8);
            String[] parts = raw.split("\\" + DELIM, 3);
            boolean pinned = "1".equals(parts[0]);
            LocalDateTime createdAt = LocalDateTime.parse(parts[1], FMT);
            long postId = Long.parseLong(parts[2]);
            return new FeedCursor(pinned, createdAt, postId);
        } catch (RuntimeException e) {
            // base64 깨짐·파싱 실패·인덱스 초과 등 → 잘못된 커서
            throw new BusinessException(ErrorCode.COMMON_INVALID_PARAM);
        }
    }
}
