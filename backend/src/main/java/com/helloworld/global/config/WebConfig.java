package com.helloworld.global.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CORS 설정. 프론트 개발/배포 도메인을 허용한다.
 * TODO: 실제 프론트 도메인으로 교체. 와일드카드(*)와 allowCredentials(true)는 함께 못 쓰므로 도메인 명시.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(
                        "http://localhost:3000",       // 프론트 로컬
                        "https://dev.example.com"      // TODO: 실제 배포 도메인
                )
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)                // Refresh Token 쿠키 전송용
                .maxAge(3600);
    }
}
