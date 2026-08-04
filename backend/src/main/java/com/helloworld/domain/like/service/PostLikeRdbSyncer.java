package com.helloworld.domain.like.service;

import com.helloworld.domain.like.entity.PostLike;
import com.helloworld.domain.like.mapper.PostLikeMapper;
import com.helloworld.domain.like.messaging.PostLikeEvent;
import com.helloworld.domain.post.service.PostService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Redis 정본을 RDB(post_likes, posts.like_count)에 반영한다.
 *
 * [왜 PostLikeService에서 분리했나]
 *  이 로직은 두 경로에서 호출된다.
 *   1. SQS Worker(PostLikeEventListener)가 큐에서 이벤트를 꺼내 비동기로 — 정상 경로
 *   2. PostLikeService.toggleLike()가 SQS 발행에 실패했을 때 동기 폴백으로
 *
 *  2번 때문에 반드시 별도 빈이어야 한다. 같은 클래스 안에서 자기 @Transactional 메서드를
 *  호출하면 Spring AOP 프록시를 거치지 않아 트랜잭션이 아예 걸리지 않는다(자기 호출 문제).
 *  PostLikeService 안에 두고 toggleLike()에서 부르면, insert와 like_count 갱신이
 *  한 트랜잭션으로 묶이지 않아 중간 실패 시 카운트만 어긋난 채로 남는다.
 *
 * [멱등성] SQS는 최소 한 번(at-least-once) 전달이라 같은 이벤트가 두 번 올 수 있다.
 *  post_likes insert/delete는 INSERT IGNORE / hard delete라 멱등하지만,
 *  like_count +1/-1은 멱등이 아니다. 완벽한 정합성이 필요해지면 카운트도
 *  "Redis 값으로 덮어쓰기" 방식으로 바꾸는 걸 고려한다(지금은 요구사항 범위 밖).
 */
@Component
@RequiredArgsConstructor
public class PostLikeRdbSyncer {

    private final PostLikeMapper postLikeMapper;
    private final PostService postService;

    @Transactional
    public void sync(PostLikeEvent event) {
        // [순서가 중요하다 — 데드락 방지]
        // posts.like_count 갱신을 post_likes 변경보다 "먼저" 한다.
        //
        // 반대 순서면 데드락이 난다. post_likes의 INSERT/DELETE는 FK(fk_post_likes_post) 검사 때문에
        // 부모인 posts 행에 S(공유) 락을 잡고, 그 뒤 UPDATE가 같은 행의 X(배타) 락을 요구한다.
        // 같은 게시물에 두 요청이 겹치면 서로 S를 든 채 X를 기다려 MySQL이 한쪽을 죽인다.
        // 그 예외는 PostLikeService.syncFallback이 삼키므로(사용자 응답은 이미 확정) 조용히
        // RDB만 어긋난다 — 10명 동시 좋아요에서 실제로 8건이 유실됐다.
        //
        // 먼저 X 락을 잡으면 뒤따르는 요청은 그 X를 기다리기만 하고(S를 든 상태가 아니므로)
        // 순차 처리된다. "가장 강한 락을 먼저, 항상 같은 순서로" 잡는 것이 데드락 회피의 기본이다.
        if (event.liked()) {
            postService.increaseLikeCount(event.postId());
            postLikeMapper.insertLikeIfAbsent(
                    PostLike.builder().postId(event.postId()).userId(event.actorUserId()).build());
        } else {
            postService.decreaseLikeCount(event.postId());
            postLikeMapper.deleteLike(event.postId(), event.actorUserId());
        }
    }
}
