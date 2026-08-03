package com.helloworld.domain.follow.support;

import com.helloworld.domain.follow.mapper.FollowMapper;
import com.helloworld.domain.follow.repository.FollowRedisRepository;
import com.helloworld.domain.follow.repository.FollowRedisRepository.FollowingSet;
import com.helloworld.domain.follow.repository.FollowRedisRepository.ScoredMember;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

/**
 * FollowBackfillRunner 단위 테스트.
 * Redis 스캔 결과(FollowRedisRepository)와 DB 쓰기(FollowMapper)를 목으로 대체해
 * "Redis의 모든 following 관계를 follows로 upsert" 로직만 검증한다.
 */
@ExtendWith(MockitoExtension.class)
class FollowBackfillRunnerTest {

    @Mock
    private FollowRedisRepository followRedis;
    @Mock
    private FollowMapper followMapper;

    @InjectMocks
    private FollowBackfillRunner runner;

    @Test
    @DisplayName("모든 following ZSET 원소를 (follower, following, score→시각)로 follows에 upsert 한다")
    void backfillsEveryRelation() {
        long s1 = 1_690_000_000_000L; // 1→2
        long s2 = 1_690_000_001_000L; // 1→3
        long s3 = 1_690_000_002_000L; // 2→3
        given(followRedis.scanAllFollowing()).willReturn(List.of(
                new FollowingSet(1L, List.of(new ScoredMember(2L, s1), new ScoredMember(3L, s2))),
                new FollowingSet(2L, List.of(new ScoredMember(3L, s3)))
        ));

        runner.run(null);

        // 각 관계가 정확한 인자로 1회씩 저장된다. createdAt은 score(epoch ms)를 systemDefault로 환산한 값
        // (= 정상 경로 applyFollowEvent와 동일 변환 → warm 복구와 round-trip 일치).
        verify(followMapper).insertFollow(1L, 2L, epochToLdt(s1));
        verify(followMapper).insertFollow(1L, 3L, epochToLdt(s2));
        verify(followMapper).insertFollow(2L, 3L, epochToLdt(s3));
    }

    @Test
    @DisplayName("Redis에 관계가 하나도 없으면 DB에 아무것도 쓰지 않는다")
    void noRelationsNoWrites() {
        given(followRedis.scanAllFollowing()).willReturn(List.of());

        runner.run(null);

        verifyNoInteractions(followMapper);
    }

    private LocalDateTime epochToLdt(long epochMs) {
        return LocalDateTime.ofInstant(Instant.ofEpochMilli(epochMs), ZoneId.systemDefault());
    }
}
