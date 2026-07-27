package com.helloworld.domain.auth.service;

import com.helloworld.domain.auth.dto.request.LoginRequest;
import com.helloworld.domain.user.entity.User;
import com.helloworld.domain.user.mapper.UserMapper;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import com.helloworld.global.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 인증 비즈니스 로직 (이메일 로그인 / 토큰 재발급 / 로그아웃).
 * - 로그인: 이메일로 조회 → 비밀번호 해시 대조 → Access+Refresh 발급, Refresh는 Redis에 저장.
 * - 재발급: Refresh 검증(+Redis 일치) → 새 Access 발급.
 * - 로그아웃: Refresh 무효화(Redis 삭제). 쿠키 삭제는 Controller가 처리.
 * 시퀀스 다이어그램(로그인/토큰 재발급)과 기능정의서(로그아웃) 기준.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final RefreshTokenStore refreshTokenStore;

    /** 발급된 토큰 쌍. Access는 응답 바디, Refresh는 쿠키로 나간다. */
    public record AuthTokens(String accessToken, String refreshToken) {}

    /** 이메일 로그인. 실패 사유(회원없음/비번불일치)를 구분하지 않고 동일 에러로 응답한다(계정 존재 노출 방지). */
    @Transactional(readOnly = true)
    public AuthTokens login(LoginRequest request) {
        User user = userMapper.selectByEmail(request.getEmail())
                .orElseThrow(() -> new BusinessException(ErrorCode.AUTH_INVALID_CREDENTIALS));

        // 소셜 전용 계정(비밀번호 없음)은 이메일 로그인 불가
        if (user.getPassword() == null
                || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new BusinessException(ErrorCode.AUTH_INVALID_CREDENTIALS);
        }

        String accessToken = jwtTokenProvider.createAccessToken(user.getUserId(), user.getRole());
        String refreshToken = jwtTokenProvider.createRefreshToken(user.getUserId(), user.getRole());
        refreshTokenStore.save(user.getUserId(), refreshToken, jwtTokenProvider.getRefreshTokenValidityMs());

        return new AuthTokens(accessToken, refreshToken);
    }

    /** Refresh Token으로 새 Access Token 발급. */
    public String reissue(String refreshToken) {
        if (refreshToken == null || !jwtTokenProvider.validate(refreshToken)) {
            throw new BusinessException(ErrorCode.AUTH_UNAUTHORIZED);
        }
        Long userId = jwtTokenProvider.getUserId(refreshToken);
        // Redis 정본과 일치해야 유효 (로그아웃/재로그인으로 무효화된 토큰 차단)
        if (!refreshTokenStore.matches(userId, refreshToken)) {
            throw new BusinessException(ErrorCode.AUTH_UNAUTHORIZED);
        }
        String role = jwtTokenProvider.getRole(refreshToken);
        return jwtTokenProvider.createAccessToken(userId, role);
    }

    /** 로그아웃. Refresh Token을 Redis에서 삭제해 무효화한다. 토큰이 없거나 무효여도 조용히 통과. */
    public void logout(String refreshToken) {
        if (refreshToken != null && jwtTokenProvider.validate(refreshToken)) {
            refreshTokenStore.delete(jwtTokenProvider.getUserId(refreshToken));
        }
    }
}
