package com.helloworld.domain.like.service;

import com.helloworld.domain.like.dto.response.LikeToggleResponse;
import com.helloworld.domain.like.dto.response.LikedPostResponse;
import com.helloworld.domain.like.dto.response.PostLikerResponse;
import com.helloworld.domain.like.entity.PostLike;
import com.helloworld.domain.like.mapper.PostLikeMapper;
import com.helloworld.domain.like.messaging.PostLikeEvent;
import com.helloworld.domain.like.messaging.PostLikeEventPublisher;
import com.helloworld.domain.post.service.PostService;
import com.helloworld.domain.user.service.UserService;
import com.helloworld.global.common.CursorResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 게시물 좋아요 비즈니스 로직.
 *
 * [학습 포인트] 정본은 Redis, RDB는 비동기 백업 (CLAUDE.md 특수 규칙)
 *  - toggleLike()는 Redis만 원자적으로 건드리고 "즉시" 결과를 반환한다. RDB는 안 건드린다.
 *  - RDB 반영(post_likes insert/delete + posts.like_count 갱신)은
 *    SQS로 이벤트를 발행해 Listener(Worker)가 비동기로 처리한다
 *    (com.helloworld.domain.like.messaging.PostLikeEventListener 참고).
 *  - 그래서 이 클래스엔 @Transactional(RDB 트랜잭션)이 필요 없다 — Redis는 트랜잭션 대상이 아니다.
 */
@Service
@RequiredArgsConstructor
public class PostLikeService {

    private static final String LIKE_USERS_KEY_PREFIX = "post:like:users:";
    private static final String LIKE_COUNT_KEY_PREFIX = "post:like:count:";

    private final RedisTemplate<String, String> redisTemplate;
    private final RedisScript<List> toggleLikeScript;
    private final PostService postService;
    private final UserService userService;
    private final PostLikeEventPublisher eventPublisher;
    private final PostLikeMapper postLikeMapper;

    /**
     * 좋아요 토글 (있으면 취소, 없으면 등록). Redis Lua 스크립트로 원자적 처리.
     *
     * @param postId 대상 게시물
     * @param userId 요청자 (좋아요를 누르는/취소하는 사람)
     */
    public LikeToggleResponse toggleLike(Long postId, Long userId) {
        // 존재하지 않는 게시물이면 POST_NOT_FOUND.
        postService.getPostOrThrow(postId);

        String usersKey = LIKE_USERS_KEY_PREFIX + postId;
        String countKey = LIKE_COUNT_KEY_PREFIX + postId;

        @SuppressWarnings("unchecked")
        List<Long> result = redisTemplate.execute(
                toggleLikeScript,
                List.of(usersKey, countKey),
                String.valueOf(userId));

        boolean liked = numberAt(result, 0) == 1L;
        long likeCount = numberAt(result, 1);

        // RDB 반영은 비동기(SQS)로 위임. 실패해도 사용자 응답(Redis 값)은 이미 확정.
        eventPublisher.publish(new PostLikeEvent(postId, userId, liked));

        return LikeToggleResponse.of(liked, likeCount);
    }

    /** 게시물에 좋아요 누른 사용자 목록 (RDB 조회, 최신순 커서 페이지네이션). */
    @Transactional(readOnly = true)
    public CursorResponse<PostLikerResponse> getLikers(Long postId, Long cursor, int size) {
        postService.getPostOrThrow(postId); // 존재 확인

        List<PostLikerResponse> fetched = postLikeMapper.selectLikersByPost(postId, cursor, size + 1);
        return CursorResponse.of(fetched, size, PostLikerResponse::getLikeId);
    }

    /** 내가(또는 특정 사용자가) 좋아요한 게시물 목록 (RDB 조회, 좋아요 누른 최신순 커서 페이지네이션). */
    @Transactional(readOnly = true)
    public CursorResponse<LikedPostResponse> getLikedPosts(Long userId, Long cursor, int size) {
        userService.getUser(userId); // 대상 사용자 존재 확인 (없으면 USER_NOT_FOUND)

        List<LikedPostResponse> fetched = postLikeMapper.selectLikedPostsByUser(userId, cursor, size + 1);
        return CursorResponse.of(fetched, size, LikedPostResponse::getLikeId);
    }

    /**
     * Redis 정본을 RDB(post_likes, posts.like_count)에 반영한다.
     * SQS Listener가 이벤트를 소비하며 호출 — Service 공개 메서드로 둬서 Listener는
     * "무슨 이벤트인지"만 알고 실제 반영 로직은 여기 그대로 재사용한다.
     */
    @Transactional
    public void syncToRdb(PostLikeEvent event) {
        if (event.liked()) {
            postLikeMapper.insertLikeIfAbsent(
                    PostLike.builder().postId(event.postId()).userId(event.actorUserId()).build());
            postService.increaseLikeCount(event.postId());
        } else {
            postLikeMapper.deleteLike(event.postId(), event.actorUserId());
            postService.decreaseLikeCount(event.postId());
        }
    }

    private long numberAt(List<Long> list, int index) {
        return ((Number) list.get(index)).longValue();
    }
}
