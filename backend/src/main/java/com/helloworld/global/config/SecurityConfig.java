package com.helloworld.global.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Spring Security 기본 설정.
 * - REST API이므로 세션 사용 안 함(STATELESS), CSRF 비활성.
 * - 인증/인가 세부 규칙(JWT 필터 등)은 auth 도메인 구현 시 확장.
 * - 지금은 개발 편의를 위해 대부분 허용. TODO: 실제 인가 규칙 적용.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(cors -> {}) // WebConfig의 CORS 설정 사용
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // 문서·헬스체크·인증/회원가입은 공개
                        .requestMatchers(
                                "/swagger-ui/**", "/v3/api-docs/**",
                                "/api/auth/**", "/api/users/check-email"
                        ).permitAll()
                        // TODO: 나머지는 인증 필요로 전환. 지금은 개발 편의상 허용
                        .anyRequest().permitAll()
                );
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
