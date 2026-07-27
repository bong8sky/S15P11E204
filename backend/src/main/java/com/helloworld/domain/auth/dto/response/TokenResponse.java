package com.helloworld.domain.auth.dto.response;

import lombok.Builder;
import lombok.Getter;

/**
 * 로그인/재발급 응답 바디. Access Token만 내려준다.
 * Refresh Token은 바디에 넣지 않고 HttpOnly 쿠키로 전달한다(탈취 방지).
 * JSON: { "access_token": ..., "token_type": "Bearer", "expires_in": 초 }
 */
@Getter
@Builder
public class TokenResponse {

    private String accessToken;
    private String tokenType;
    private Long expiresIn;   // Access Token 만료까지 남은 시간(초)

    public static TokenResponse of(String accessToken, long accessTokenValidityMs) {
        return TokenResponse.builder()
                .accessToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(accessTokenValidityMs / 1000)
                .build();
    }
}
