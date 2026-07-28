package com.helloworld.global.security;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 컨트롤러 파라미터에 붙여 "현재 로그인 사용자 id(Long)"를 주입받는다.
 *
 * 사용 예:
 *   public ResponseEntity<...> createPost(@LoginUserId Long userId, ...) { ... }
 *
 * 실제 주입은 {@link LoginUserIdArgumentResolver}가 담당한다.
 * (auth 도메인 인증 규격 — JWT 필터가 SecurityContext에 사용자를 심고, 이 애노테이션으로 꺼낸다)
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
public @interface LoginUserId {
}
