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
 * [스위치] app.sqs.enabled=true 일 때만 이 Bean이 만들어진다. 기본값은 꺼짐이고, 팔로우
 *  Worker(FollowEventWorker)와 같은 프로퍼티·같은 조건식을 쓴다.
 *
 *  ⚠️ 이 Worker의 이전 버전은 matchIfMissing = true(설정이 없으면 켜짐)였고, 그게 운영을 내렸다.
 *     리스너가 켜지면 spring-cloud-aws가 기동 시점에 큐 속성을 해석하는데, 기본
 *     QueueNotFoundStrategy가 CREATE라 큐가 없으면 sqs:CreateQueue를 호출한다.
 *     서버 역할에 그 권한이 없어 403이 났다:
 *
 *       Error resolving attributes for queue post-like-events with strategy CREATE
 *         Caused by: SqsException: User: ...AmazonLightsailInstanceRole... is not authorized
 *         to perform: sqs:createqueue ... (403)
 *
 *     큐 해석은 '기동 시점'이라 여기서 실패하면 ApplicationContext가 못 뜨고 프로세스가 종료된다
 *     → 도커 재시작 → 무한 루프(API 502). 운영뿐 아니라 ElasticMQ를 안 띄운 팀원 로컬도 전부
 *     앱이 안 떴다. 그래서 인프라(큐·자격증명)가 준비된 환경에서만 명시적으로 켠다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.sqs.enabled", havingValue = "true")
public class PostLikeEventListener {

    private final PostLikeService postLikeService;

    @SqsListener("${app.sqs.post-like-queue:helloworld-post-like-events}")
    public void handle(PostLikeEvent event) {
        log.info("좋아요 이벤트 수신: postId={}, actorUserId={}, liked={}",
                event.postId(), event.actorUserId(), event.liked());

        postLikeService.syncToRdb(event);
    }
}
