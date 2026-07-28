package com.helloworld.global.security;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.MethodParameter;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/**
 * ⚠️ 임시 구현 (auth 도메인 미완성 상태 개발용).
 *
 * {@link LoginUserId} 파라미터에 현재 로그인 사용자 id를 주입한다.
 * 지금은 JWT 인증 필터가 없어서, 개발 편의상 다음 순서로 userId를 결정한다.
 *   1) 요청 헤더 X-Dev-User-Id 값 (여러 사용자 테스트용)
 *   2) 없으면 기본값 1L
 *
 * TODO(auth 담당): JWT 필터 완성 후, SecurityContext의 principal(LoginUser)에서
 *   userId를 꺼내도록 이 리졸버 내부를 교체하고, 인증 없으면
 *   BusinessException(ErrorCode.AUTH_UNAUTHORIZED)을 던지도록 한다.
 */
@Slf4j
@Component
public class LoginUserIdArgumentResolver implements HandlerMethodArgumentResolver {

    private static final String DEV_USER_HEADER = "X-Dev-User-Id";
    private static final Long DEV_DEFAULT_USER_ID = 1L;

    @Override
    public boolean supportsParameter(MethodParameter parameter) {
        return parameter.hasParameterAnnotation(LoginUserId.class)
                && parameter.getParameterType().equals(Long.class);
    }

    @Override
    public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                                  NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
        HttpServletRequest request = webRequest.getNativeRequest(HttpServletRequest.class);
        String header = request != null ? request.getHeader(DEV_USER_HEADER) : null;

        Long userId = DEV_DEFAULT_USER_ID;
        if (header != null && !header.isBlank()) {
            try {
                userId = Long.valueOf(header.trim());
            } catch (NumberFormatException ignored) {
                // 잘못된 헤더는 무시하고 기본값 사용
            }
        }
        log.warn("[임시 인증] LoginUserId={} (auth 필터 미적용 상태). 운영 전 실제 인증으로 교체 필요", userId);
        return userId;
    }
}
