package com.helloworld.domain.follow.event;

import io.awspring.cloud.sqs.operations.SqsTemplate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 팔로우 이벤트를 SQS로 발행한다. (RDB 비동기 반영용)
 * - app.sqs.enabled=false면 발행을 건너뛴다(로컬 SQS 없이도 Redis 기반 팔로우는 정상 동작).
 * - 발행 실패해도 예외를 밖으로 던지지 않는다: Redis에는 이미 반영됐으므로 사용자 응답을 막지 않는다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class FollowEventPublisher {

    private final SqsTemplate sqsTemplate;

    @Value("${app.sqs.enabled:false}")
    private boolean enabled;

    @Value("${app.sqs.follow-queue}")
    private String queueName;

    public void publish(FollowEvent event) {
        if (!enabled) {
            return;
        }
        try {
            sqsTemplate.send(queueName, event);
        } catch (Exception e) {
            // 발행 실패 = RDB 반영 지연/누락. Redis 정본은 이미 갱신됨. (추후 아웃박스/재시도 보강 여지)
            log.warn("팔로우 이벤트 발행 실패 (type={}, {}->{}): {}",
                    event.getType(), event.getFollowerId(), event.getFollowingId(), e.getMessage());
        }
    }
}
