package com.helloworld.domain.follow.support;

import com.helloworld.domain.follow.mapper.FollowMapper;
import com.helloworld.domain.follow.repository.FollowRedisRepository;
import com.helloworld.domain.follow.repository.FollowRedisRepository.FollowingSet;
import com.helloworld.domain.follow.repository.FollowRedisRepository.ScoredMember;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * 팔로우 관계 1회성 백필 러너.
 *
 * <p>배경: 팔로우 정본은 Redis(user:following:*)이고 follows 테이블은 SQS 비동기 백업이다.
 * SQS가 꺼져 있던 기간에 생긴 관계는 follows에 없어서, 그 상태에서 Redis 키가 유실되면
 * 캐시 미스 복구(warm)가 "0건"으로 잘못 복원해 관계가 사라진다.
 * 이 러너는 현재 Redis에 있는 모든 팔로우 관계를 follows로 옮겨, 복구원(follows)을 실제로 채운다.
 *
 * <p>안전성:
 * <ul>
 *   <li>{@code app.follow.backfill.enabled=true}일 때만 빈으로 등록된다(기본 false → 평소 배포에 무해).</li>
 *   <li>Redis는 SCAN + 읽기만 한다(상태 변경 없음).</li>
 *   <li>insertFollow는 ON DUPLICATE KEY UPDATE(upsert) → 여러 번 실행해도 행이 중복되지 않고 에러도 없다.
 *       SQS Worker가 이미 넣은 행과 겹쳐도 안전(멱등).</li>
 * </ul>
 *
 * <p>실행 순서: 반드시 SQS를 먼저 켜(신규 변경분이 follows로 흐르게) 놓은 뒤 이 백필을 돌린다.
 * 백필 완료 후에는 플래그를 false로 되돌려 재시작마다 스캔이 도는 것을 막는다.
 *
 * <p>참고: insertFollow는 ON DUPLICATE KEY UPDATE라 반환 affected-rows가 신규/기존을 신뢰성 있게
 * 구분하지 못한다(기존 행에도 1을 반환할 수 있음). 그래서 "신규 N건"이 아니라 "관계 N건 upsert"로 로그를 남긴다.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "app.follow.backfill.enabled", havingValue = "true")
@RequiredArgsConstructor
public class FollowBackfillRunner implements ApplicationRunner {

    private final FollowRedisRepository followRedis;
    private final FollowMapper followMapper;

    @Override
    public void run(ApplicationArguments args) {
        log.info("[follow-backfill] 시작: Redis user:following:* → follows 백필");

        int keys = 0;
        int seen = 0;
        for (FollowingSet set : followRedis.scanAllFollowing()) {
            keys++;
            for (ScoredMember member : set.members()) {
                seen++;
                LocalDateTime createdAt = LocalDateTime.ofInstant(
                        Instant.ofEpochMilli(member.score()), ZoneId.systemDefault());
                // upsert(ON DUPLICATE KEY UPDATE): 신규면 삽입, 이미 있으면 no-op → 멱등
                followMapper.insertFollow(set.followerId(), member.id(), createdAt);
            }
        }

        log.info("[follow-backfill] 완료: following 키 {}개, 관계 {}건 upsert (SQS Worker가 이미 넣은 건은 자동 무시)",
                keys, seen);
    }
}
