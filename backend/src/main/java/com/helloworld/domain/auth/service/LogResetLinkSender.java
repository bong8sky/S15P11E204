package com.helloworld.domain.auth.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * 개발용 링크 전달: 실제 메일 대신 <b>로그로 출력</b>한다. 이메일 인프라·자격증명 없이 전체 흐름을
 * 완성·검증하기 위한 골격 구현체다.
 *
 * <p><b>⚠️ 운영 주의</b>: 재설정 링크를 로그에 남기는 것은 그 자체로 보안 구멍이다. 운영에서는
 * 이메일 발송 구현체({@code GmailResetLinkSender}, spring-boot-starter-mail 도입 후 추가)로 교체하고,
 * 그때 이 빈은 로컬 프로파일로 한정한다(예: {@code @Profile("local")} / {@code @ConditionalOnProperty}).
 */
@Slf4j
@Component
public class LogResetLinkSender implements ResetLinkSender {

    @Override
    public void send(String email, String resetLink) {
        log.info("[PW-RESET] 재설정 링크 발송(로그 대체) to={} link={}", email, resetLink);
    }
}
