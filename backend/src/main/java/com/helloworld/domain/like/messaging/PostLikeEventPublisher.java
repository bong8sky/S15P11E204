package com.helloworld.domain.like.messaging;

import io.awspring.cloud.sqs.operations.SqsTemplate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 좋아요 토글 이벤트를 SQS로 발행한다.
 * PostLikeService가 Redis 원자적 토글에 성공한 "직후"에 호출한다 — 사용자 응답은 이미 나간 뒤라
 * 여기서 SQS 발행이 늦거나 실패해도 사용자가 느끼는 응답 속도엔 영향이 없다(비동기 반영이 목적).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PostLikeEventPublisher {

    private final SqsTemplate sqsTemplate;

    @Value("${app.sqs.post-like-queue:post-like-events}")
    private String queueName;

    public void publish(PostLikeEvent event) {
        try {
            sqsTemplate.send(to -> to.queue(queueName).payload(event));
        } catch (Exception e) {
            // SQS 발행 실패는 사용자 응답을 막지 않는다. Redis가 이미 정본을 갖고 있으니
            // RDB 반영/알림 생성만 지연될 뿐 — 모니터링으로 감지해서 재처리하면 된다.
            log.error("좋아요 이벤트 발행 실패: postId={}, actorUserId={}", event.postId(), event.actorUserId(), e);
        }
    }
}
