package com.helloworld.domain.post.service;

import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;

/**
 * 메인 피드(팔로우 상단 고정) 커서. 정렬 키 (is_pinned, created_at, post_id)와
 * 고정 판정 기준시각 asOf를 담는다.
 *
 * <p>클라이언트에는 <b>불투명 base64 토큰</b>으로 내려간다 — 프론트는 내용을 해석하지 않고
 * 받은 문자열을 다음 요청에 그대로 되돌려주기만 하면 된다. 그래서 나중에 커서에 값을 더 넣거나
 * 정렬을 바꿔도 프론트 계약(문자열)은 그대로다.
 *
 * <p><b>asOf(고정 기준시각)를 커서에 싣는 이유</b>: 고정 판정은
 * {@code created_at >= asOf - INTERVAL 30 MINUTE}인데, 페이지마다 NOW()로 재계산하면
 * 스크롤 중 30분 경계를 넘긴 글이 고정→비고정으로 바뀌며 <b>이미 본 글이 다시 나오는 중복</b>이 생긴다.
 * 첫 페이지에서 DB NOW()를 asOf로 고정해 커서에 싣고 이후 페이지가 재사용하면, 한 스크롤 세션 동안
 * 고정 판정이 일관돼 중복이 없어진다.
 *
 * <p>내부 표현은 {@code "{0|1}|{createdAt ISO}|{postId}|{asOf ISO}"}를 base64url로 인코딩한 값이다.
 */
record FeedCursor(boolean pinned, LocalDateTime createdAt, long postId, LocalDateTime asOf) {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
    private static final String DELIM = "|";

    /** 커서를 불투명 base64url 토큰으로 인코딩한다. */
    static String encode(FeedCursor cursor) {
        String raw = (cursor.pinned ? "1" : "0") + DELIM
                + cursor.createdAt.format(FMT) + DELIM
                + cursor.postId + DELIM
                + cursor.asOf.format(FMT);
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
            String[] parts = raw.split("\\" + DELIM, 4);
            boolean pinned = "1".equals(parts[0]);
            LocalDateTime createdAt = LocalDateTime.parse(parts[1], FMT);
            long postId = Long.parseLong(parts[2]);
            LocalDateTime asOf = LocalDateTime.parse(parts[3], FMT);
            return new FeedCursor(pinned, createdAt, postId, asOf);
        } catch (RuntimeException e) {
            // base64 깨짐·파싱 실패·인덱스 초과 등 → 잘못된 커서
            throw new BusinessException(ErrorCode.COMMON_INVALID_PARAM);
        }
    }
}
