package com.helloworld.domain.like.service;

import com.helloworld.domain.comment.service.CommentService;
import com.helloworld.domain.like.dto.response.LikeToggleResponse;
import com.helloworld.domain.like.entity.CommentLike;
import com.helloworld.domain.like.mapper.CommentLikeMapper;
import com.helloworld.domain.like.messaging.CommentLikeEvent;
import com.helloworld.domain.like.messaging.CommentLikeEventPublisher;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * 댓글 좋아요 비즈니스 로직. 정본은 Redis, RDB(comment_likes)는 SQS 비동기 백업.
 * (PostLikeService 미러. 단 SQS 발행/소비는 배포 안전한 팔로우 패턴을 따른다.)
 *
 * 토글은 Redis만 즉시 건드려 응답하고, RDB 반영(comment_likes + comments.like_count)은 SQS Worker가
 * syncToRdb로 비동기 처리한다. 카운트 갱신은 comment 도메인(CommentService)에 위임한다.
 */
@Service
@RequiredArgsConstructor
public class CommentLikeService {

    private static final String LIKE_USERS_KEY_PREFIX = "comment:like:users:";
    private static final String LIKE_COUNT_KEY_PREFIX = "comment:like:count:";

    private final RedisTemplate<String, String> redisTemplate;
    private final RedisScript<List> toggleLikeScript;
    private final CommentLikeMapper commentLikeMapper;
    private final CommentLikeEventPublisher eventPublisher;
    private final CommentService commentService;   // comments.like_count 갱신 위임 (comment 도메인)

    /**
     * 좋아요 토글 (있으면 취소, 없으면 등록). Redis Lua 스크립트로 원자적 처리.
     * Redis만 즉시 건드리고 결과를 바로 반환하며, RDB 반영은 SQS로 위임한다.
     */
    public LikeToggleResponse toggleLike(Long commentId, Long userId) {
        if (!commentLikeMapper.existsActiveComment(commentId)) {
            throw new BusinessException(ErrorCode.COMMENT_NOT_FOUND);
        }

        String usersKey = LIKE_USERS_KEY_PREFIX + commentId;
        String countKey = LIKE_COUNT_KEY_PREFIX + commentId;

        @SuppressWarnings("unchecked")
        List<Long> result = redisTemplate.execute(
                toggleLikeScript,
                List.of(usersKey, countKey),
                String.valueOf(userId));

        boolean liked = numberAt(result, 0) == 1L;
        long likeCount = numberAt(result, 1);

        // RDB 반영은 비동기(SQS)로 위임. 실패해도 사용자 응답(Redis 값)은 이미 확정.
        eventPublisher.publish(new CommentLikeEvent(commentId, userId, liked));

        return LikeToggleResponse.of(liked, likeCount);
    }

    /**
     * Redis 정본을 RDB에 반영한다. SQS Worker가 이벤트를 소비하며 호출.
     * comment_likes는 INSERT IGNORE / hard delete라 중복 이벤트(at-least-once)에도 멱등하다.
     *
     * comments.like_count도 멱등해야 한다 — 실제로 행이 바뀐 경우(insert가 새 행을 넣었거나
     * delete가 기존 행을 지운 경우)에만 ±1 한다. 그렇지 않으면 SQS가 같은 이벤트를 두 번 전달할 때
     * comment_likes는 유니크 제약으로 1행을 유지하는데 like_count만 두 번 증가해 어긋난다.
     * (GREATEST(...,0)는 음수만 막지 초과 카운트는 막지 못한다.)
     */
    @Transactional
    public void syncToRdb(CommentLikeEvent event) {
        if (event.isLiked()) {
            int inserted = commentLikeMapper.insertLikeIfAbsent(
                    CommentLike.builder()
                            .commentId(event.getCommentId())
                            .userId(event.getActorUserId())
                            .build());
            if (inserted > 0) {
                commentService.increaseLikeCount(event.getCommentId());
            }
        } else {
            int deleted = commentLikeMapper.deleteLike(event.getCommentId(), event.getActorUserId());
            if (deleted > 0) {
                commentService.decreaseLikeCount(event.getCommentId());
            }
        }
    }

    private long numberAt(List<Long> list, int index) {
        return ((Number) list.get(index)).longValue();
    }
}
