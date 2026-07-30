package com.helloworld.domain.follow.service;

import com.helloworld.domain.follow.domain.FollowUserRow;
import com.helloworld.domain.follow.dto.response.FollowCountResponse;
import com.helloworld.domain.follow.dto.response.FollowListResponse;
import com.helloworld.domain.follow.dto.response.FollowToggleResponse;
import com.helloworld.domain.follow.dto.response.FollowUserResponse;
import com.helloworld.domain.follow.event.FollowEvent;
import com.helloworld.domain.follow.event.FollowEventPublisher;
import com.helloworld.domain.follow.event.FollowEventType;
import com.helloworld.domain.follow.mapper.FollowMapper;
import com.helloworld.domain.follow.repository.FollowRedisRepository;
import com.helloworld.domain.follow.repository.FollowRedisRepository.ScoredMember;
import com.helloworld.domain.follow.repository.FollowRedisRepository.ToggleResult;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 팔로우 서비스. 관계·카운트 정본은 Redis(ZSET).
 * 1단계: Redis 토글/조회만. RDB(follows) 반영은 2단계(SQS 이벤트 → Worker)에서 추가.
 */
@Service
@RequiredArgsConstructor
public class FollowService {

    /** 목록 페이지 최대 크기. 과대/음수 size로 인한 전체 조회·DoS를 막기 위해 이 범위로 clamp한다. */
    private static final int MAX_PAGE_SIZE = 100;

    private final FollowRedisRepository followRedis;
    private final FollowMapper followMapper;
    private final FollowEventPublisher followEventPublisher;

    /** 팔로우 (followerId = 로그인 사용자, followingId = 대상) */
    public FollowToggleResponse follow(long followerId, long followingId) {
        if (followerId == followingId) {
            throw new BusinessException(ErrorCode.CANNOT_FOLLOW_SELF);
        }
        ensureUserExists(followingId);
        long occurredAt = System.currentTimeMillis();
        ToggleResult result = followRedis.follow(followerId, followingId, occurredAt);
        // 실제 상태 변화(신규 팔로우)일 때만 RDB 반영 이벤트 발행 (멱등 재요청은 불필요한 발행/DB no-op 방지)
        if (result.changed()) {
            followEventPublisher.publish(new FollowEvent(FollowEventType.FOLLOW, followerId, followingId, occurredAt));
        }
        return FollowToggleResponse.of(true, result.followerCount());
    }

    /** 언팔로우 (멱등: 이미 아니어도 에러 없이 현재 상태 반환) */
    public FollowToggleResponse unfollow(long followerId, long followingId) {
        ensureUserExists(followingId);
        long occurredAt = System.currentTimeMillis();
        ToggleResult result = followRedis.unfollow(followerId, followingId);
        // 실제 관계가 있던 경우에만 삭제 이벤트 발행
        if (result.changed()) {
            followEventPublisher.publish(new FollowEvent(FollowEventType.UNFOLLOW, followerId, followingId, occurredAt));
        }
        return FollowToggleResponse.of(false, result.followerCount());
    }

    /**
     * 팔로우 상태 단건 조회 (프로필 페이지 팔로우 버튼용).
     * viewer(로그인 사용자)가 target을 팔로우 중인지 + target의 팔로워 수를 반환한다.
     * 리로드 시에도 버튼 상태(팔로우 하기/팔로우 중)를 정확히 그릴 수 있게 한다.
     */
    @Transactional(readOnly = true)
    public FollowToggleResponse followStatus(long viewerId, long targetId) {
        ensureUserExists(targetId);
        boolean isFollowing = followRedis.isFollowing(viewerId, List.of(targetId))
                .stream().findFirst().orElse(false);
        long followerCount = followRedis.countFollowers(targetId);
        return FollowToggleResponse.of(isFollowing, followerCount);
    }

    /** SQS Worker가 소비한 이벤트를 RDB(follows)에 반영. 관계 정본은 Redis, 여기는 비동기 백업. */
    @Transactional
    public void applyFollowEvent(FollowEvent event) {
        switch (event.getType()) {
            case FOLLOW -> {
                LocalDateTime createdAt = LocalDateTime.ofInstant(
                        Instant.ofEpochMilli(event.getOccurredAt()), ZoneId.systemDefault());
                followMapper.insertFollow(event.getFollowerId(), event.getFollowingId(), createdAt);
            }
            case UNFOLLOW -> followMapper.deleteFollow(event.getFollowerId(), event.getFollowingId());
        }
    }

    @Transactional(readOnly = true)
    public FollowCountResponse followingCount(long userId) {
        ensureUserExists(userId);
        return FollowCountResponse.following(followRedis.countFollowing(userId));
    }

    @Transactional(readOnly = true)
    public FollowCountResponse followerCount(long userId) {
        ensureUserExists(userId);
        return FollowCountResponse.follower(followRedis.countFollowers(userId));
    }

    @Transactional(readOnly = true)
    public FollowListResponse followingList(long viewerId, long userId, Long cursor, int size) {
        ensureUserExists(userId);
        int pageSize = normalizePageSize(size);
        return buildList(viewerId, followRedis.listFollowing(userId, cursor, pageSize + 1), pageSize);
    }

    @Transactional(readOnly = true)
    public FollowListResponse followerList(long viewerId, long userId, Long cursor, int size) {
        ensureUserExists(userId);
        int pageSize = normalizePageSize(size);
        return buildList(viewerId, followRedis.listFollowers(userId, cursor, pageSize + 1), pageSize);
    }

    /** size를 [1, MAX_PAGE_SIZE]로 clamp. 음수/0 → 1, 과대값 → 상한. (pageSize+1 오버플로도 방지) */
    private int normalizePageSize(int size) {
        if (size < 1) {
            return 1;
        }
        return Math.min(size, MAX_PAGE_SIZE);
    }

    /**
     * ZSET에서 뽑은 (id, score) 목록에 users 프로필 + 뷰어 기준 팔로우 여부를 붙여 응답을 만든다.
     * has_next 판단을 위해 size+1개를 받아 마지막 1개는 잘라낸다.
     */
    private FollowListResponse buildList(long viewerId, List<ScoredMember> raw, int size) {
        boolean hasNext = raw.size() > size;
        List<ScoredMember> page = hasNext ? raw.subList(0, size) : raw;
        if (page.isEmpty()) {
            return FollowListResponse.of(List.of(), null, false);
        }

        List<Long> ids = page.stream().map(ScoredMember::id).toList();
        Map<Long, FollowUserRow> profiles = followMapper.selectUsersByIds(ids).stream()
                .collect(Collectors.toMap(FollowUserRow::getUserId, row -> row));
        List<Boolean> flags = followRedis.isFollowing(viewerId, ids);

        List<FollowUserResponse> content = new ArrayList<>();
        for (int i = 0; i < ids.size(); i++) {
            FollowUserRow row = profiles.get(ids.get(i));
            if (row == null) {
                continue; // 프로필이 없는(탈퇴 등) 사용자는 목록에서 제외
            }
            boolean isFollowing = i < flags.size() && Boolean.TRUE.equals(flags.get(i));
            content.add(FollowUserResponse.of(
                    row.getUserId(), row.getNickname(), row.getProfileImageUrl(), isFollowing));
        }

        Long nextCursor = hasNext ? page.get(page.size() - 1).score() : null;
        return FollowListResponse.of(content, nextCursor, hasNext);
    }

    private void ensureUserExists(long userId) {
        if (!followMapper.existsUser(userId)) {
            throw new BusinessException(ErrorCode.USER_NOT_FOUND);
        }
    }
}
