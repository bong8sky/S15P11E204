package com.helloworld.domain.like.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 댓글 좋아요 <b>읽기 전용</b> 조회 서비스. 목록 화면이 각 댓글의 {@code is_liked}/{@code like_count}를
 * Redis 정본에서 배치로 읽을 때 쓴다.
 *
 * <p><b>왜 별도 빈으로 분리했나 (순환참조 방지)</b>
 * <ul>
 *   <li>{@code CommentService.getComments}(목록)가 좋아요 정보를 붙이려면 좋아요 도메인을 호출해야 한다.</li>
 *   <li>그런데 {@code CommentLikeService}는 이미 카운트 갱신 때문에 {@code CommentService}를 의존한다.</li>
 *   <li>둘이 서로 부르면 스프링 기동 시 순환참조로 실패한다. 그래서 <b>읽기 전용을 이 빈으로 떼어내</b>
 *       {@code CommentService → CommentLikeQueryService}(단방향)만 만든다. 이 빈은 Redis만 의존한다.</li>
 * </ul>
 *
 * <p><b>왜 Redis 정본을 읽나 (comments.like_count 컬럼이 아니라)</b>: 카운트/좋아요 여부의 정본은 Redis다.
 * DB 컬럼은 SQS 비동기 백업본이라 워커가 밀리면 잠깐 어긋날 수 있다. 목록은 정본을 그대로 보여줘 항상 정확하다.
 */
@Service
@RequiredArgsConstructor
public class CommentLikeQueryService {

    /**
     * 여러 댓글의 (좋아요 여부, 좋아요 수)를 한 번에 읽는다.
     * KEYS = [users:c1, count:c1, users:c2, count:c2, ...] (댓글마다 두 개씩), ARGV[1] = 조회자 userId.
     * 반환은 평면 배열 [liked0, count0, liked1, count1, ...]. 존재하지 않는 카운트 키는 0으로 본다.
     * (한 번의 왕복 + Lua 원자 실행으로 N개 댓글을 처리 — 파이프라인 대비 라운드트립을 최소화.)
     */
    private static final RedisScript<List> BATCH_STATUS_SCRIPT = new DefaultRedisScript<>("""
            local res = {}
            local user = ARGV[1]
            for i = 1, #KEYS, 2 do
                if redis.call('SISMEMBER', KEYS[i], user) == 1 then
                    res[#res + 1] = 1
                else
                    res[#res + 1] = 0
                end
                res[#res + 1] = tonumber(redis.call('GET', KEYS[i + 1])) or 0
            end
            return res
            """, List.class);

    private final RedisTemplate<String, String> redisTemplate;

    /**
     * commentIds 각각의 좋아요 상태를 Redis에서 배치로 읽어 {@code commentId -> 상태} 맵으로 반환한다.
     *
     * @param commentIds  조회할 댓글 id 목록 (비어 있으면 빈 맵)
     * @param loginUserId 조회자 id — is_liked 판단용. null(비로그인)이면 모든 is_liked=false
     */
    public Map<Long, CommentLikeStatus> getLikeStatuses(List<Long> commentIds, Long loginUserId) {
        Map<Long, CommentLikeStatus> result = new HashMap<>();
        if (commentIds == null || commentIds.isEmpty()) {
            return result;
        }

        List<String> keys = new ArrayList<>(commentIds.size() * 2);
        for (Long commentId : commentIds) {
            keys.add(CommentLikeKeys.USERS_PREFIX + commentId);
            keys.add(CommentLikeKeys.COUNT_PREFIX + commentId);
        }
        // 비로그인은 어떤 Set에도 속하지 않는 값을 넘겨 is_liked=false가 되게 한다.
        String viewer = (loginUserId == null) ? "" : String.valueOf(loginUserId);

        @SuppressWarnings("unchecked")
        List<Long> flat = redisTemplate.execute(BATCH_STATUS_SCRIPT, keys, viewer);
        if (flat == null) {
            return result; // 방어적: 스크립트가 값을 못 주면 모두 미조회로 남김(호출부가 0으로 처리)
        }

        for (int i = 0; i < commentIds.size(); i++) {
            boolean liked = numberAt(flat, i * 2) == 1L;
            long likeCount = numberAt(flat, i * 2 + 1);
            result.put(commentIds.get(i), new CommentLikeStatus(liked, likeCount));
        }
        return result;
    }

    private long numberAt(List<Long> list, int index) {
        if (index >= list.size() || list.get(index) == null) {
            return 0L;
        }
        return ((Number) list.get(index)).longValue();
    }

    /** 한 댓글의 좋아요 표시 상태. */
    public record CommentLikeStatus(boolean liked, long likeCount) {
    }
}
