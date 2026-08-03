package com.helloworld.domain.like.messaging;

import com.helloworld.domain.like.service.PostLikeService;
import io.awspring.cloud.sqs.annotation.SqsListener;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * 좋아요 이벤트 Worker.
 * SQS 큐를 폴링하다가 메시지가 오면 Redis(정본)에서 이미 확정된 결과를 RDB(post_likes, posts.like_count)에
 * 뒤늦게 반영한다. Redis는 이미 PostLikeService.toggleLike()에서 처리가 끝난 뒤라, 여기선 "따라잡기"만 한다.
 *
 * [학습 포인트] SQS는 최소 한 번(at-least-once) 전달을 보장한다 — 같은 메시지가 두 번 와도
 *  postLikeService.syncToRdb()는 INSERT IGNORE / hard delete라 멱등(idempotent)하게 처리된다.
 *  다만 like_count +1/-1은 멱등이 아니므로, 완벽한 정합성이 필요하면 나중에 카운트도
 *  "Redis 값으로 덮어쓰기" 방식으로 바꾸는 걸 고려한다(지금은 요구사항 범위 밖).
 *
 * 알림 생성은 이번 범위에서 뺐다 (알림 도메인은 아직 미착수 — 필요해지면 이 Listener에서
 * event.liked() && actor != owner 조건으로 알림 서비스를 호출하도록 이어붙이면 된다).
 *
 * [학습 포인트] app.sqs.listener-enabled=false 로 끄면 이 Bean 자체가 안 만들어져서
 *  앱 시작 시 SQS 큐에 붙으려는 시도를 아예 안 한다. 실제 AWS 큐/자격증명이 없는 개인 로컬 환경에서
 *  (docker-compose/EC2 배포는 기본값 true라 영향 없음) 앱을 띄우기 위한 스위치 — 각자
 *  application-local.yml(git 미추적)에서 false로 두면 된다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.sqs", name = "listener-enabled", havingValue = "true", matchIfMissing = true)
public class PostLikeEventListener {

    private final PostLikeService postLikeService;

    @SqsListener("${app.sqs.post-like-queue:post-like-events}")
    public void handle(PostLikeEvent event) {
        log.info("좋아요 이벤트 수신: postId={}, actorUserId={}, liked={}",
                event.postId(), event.actorUserId(), event.liked());

        postLikeService.syncToRdb(event);
    }
}
