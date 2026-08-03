package com.helloworld.domain.like.messaging;

import io.awspring.cloud.sqs.operations.SqsTemplate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 좋아요 토글 이벤트를 SQS로 발행한다. (RDB 비동기 반영용)
 * PostLikeService가 Redis 원자적 토글에 성공한 "직후"에 호출한다 — 사용자 응답은 이미 확정된 뒤라
 * 여기서 발행이 늦거나 실패해도 사용자가 느끼는 응답에는 영향이 없다.
 *
 * 팔로우의 FollowEventPublisher와 같은 방식을 따른다:
 *  - app.sqs.enabled=false(기본)면 발행을 건너뛴다. SQS 없이도 Redis 기반 좋아요는 정상 동작하고,
 *    RDB 비동기 반영만 일어나지 않는다.
 *  - SqsTemplate은 ObjectProvider로 선택 주입한다. 이전 버전은 {@code private final SqsTemplate}
 *    필수 주입이라 SQS 자동설정이 없는 환경에서 의존성 해결에 실패했고, 좋아요 하나 때문에
 *    ApplicationContext 전체가 못 떴다.
 *  - sendAsync(논블로킹)로 발행해 좋아요 응답 경로를 막지 않는다. 동기 send()는 큐가 없을 때
 *    CreateQueue 403을 기다리는 시간이 좋아요 API 응답에 그대로 붙는다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PostLikeEventPublisher {

    private final ObjectProvider<SqsTemplate> sqsTemplateProvider;

    @Value("${app.sqs.enabled:false}")
    private boolean enabled;

    @Value("${app.sqs.post-like-queue:helloworld-post-like-events}")
    private String queueName;

    public void publish(PostLikeEvent event) {
        if (!enabled) {
            return;
        }
        SqsTemplate sqsTemplate = sqsTemplateProvider.getIfAvailable();
        if (sqsTemplate == null) {
            log.warn("app.sqs.enabled=true 이나 SqsTemplate 빈이 없어 좋아요 이벤트 발행을 건너뜁니다.");
            return;
        }
        try {
            sqsTemplate.sendAsync(queueName, event)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            // Redis가 이미 정본을 갖고 있으니 RDB 반영만 지연될 뿐이다.
                            log.warn("좋아요 이벤트 발행 실패 (postId={}, actorUserId={}): {}",
                                    event.postId(), event.actorUserId(), ex.getMessage());
                        }
                    });
        } catch (Exception e) {
            log.warn("좋아요 이벤트 발행 요청 실패 (postId={}): {}", event.postId(), e.getMessage());
        }
    }
}
