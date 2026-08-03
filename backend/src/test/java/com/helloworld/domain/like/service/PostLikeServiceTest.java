package com.helloworld.domain.like.service;

import com.helloworld.domain.like.dto.response.LikeToggleResponse;
import com.helloworld.domain.like.dto.response.LikedPostResponse;
import com.helloworld.domain.like.dto.response.PostLikerResponse;
import com.helloworld.domain.like.mapper.PostLikeMapper;
import com.helloworld.domain.like.messaging.PostLikeEvent;
import com.helloworld.domain.like.messaging.PostLikeEventPublisher;
import com.helloworld.domain.post.entity.Post;
import com.helloworld.domain.post.service.PostService;
import com.helloworld.domain.user.service.UserService;
import com.helloworld.global.common.CursorResponse;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

/**
 * PostLikeService 단위 테스트 (순수 Mockito — 실제 Redis/MySQL/SQS 인프라 불필요).
 * Maven + JDK 17이 설치된 로컬 환경에서 `mvn -pl backend test` (또는 IDE에서 직접 실행)로 돌릴 수 있다.
 *
 * 검증 포인트 (CLAUDE.md 특수 규칙 기준):
 *  1) toggleLike()는 Redis Lua 결과로 즉시 응답을 만들고 SQS 이벤트만 발행한다 — RDB(Mapper)는 절대 직접 건드리지 않는다.
 *  2) syncToRdb()는 이벤트의 liked 값에 따라 insert+increase 또는 delete+decrease를 정확히 호출한다.
 *  3) getLikers()/getLikedPosts()는 존재 확인(post/user) 후 size+1 조회 결과를 CursorResponse로 변환한다.
 */
@ExtendWith(MockitoExtension.class)
class PostLikeServiceTest {

    private static final Long POST_ID = 1L;
    private static final Long USER_ID = 100L;

    @Mock
    private RedisTemplate<String, String> redisTemplate;
    @Mock
    private RedisScript<List> toggleLikeScript;
    @Mock
    private PostService postService;
    @Mock
    private UserService userService;
    @Mock
    private PostLikeEventPublisher eventPublisher;
    @Mock
    private PostLikeMapper postLikeMapper;

    private PostLikeService postLikeService;

    @BeforeEach
    void setUp() {
        postLikeService = new PostLikeService(
                redisTemplate, toggleLikeScript, postService, userService, eventPublisher, postLikeMapper);
    }

    // ---------- toggleLike ----------

    @Test
    void toggleLike_whenLiking_returnsLikedTrueAndPublishesEvent() {
        given(postService.getPostOrThrow(POST_ID)).willReturn(new Post());
        given(redisTemplate.execute(eq(toggleLikeScript), anyList(), any()))
                .willReturn(List.of(1L, 5L));

        LikeToggleResponse response = postLikeService.toggleLike(POST_ID, USER_ID);

        assertThat(response.getIsLiked()).isTrue();
        assertThat(response.getLikeCount()).isEqualTo(5L);

        ArgumentCaptor<PostLikeEvent> captor = ArgumentCaptor.forClass(PostLikeEvent.class);
        verify(eventPublisher).publish(captor.capture());
        assertThat(captor.getValue()).isEqualTo(new PostLikeEvent(POST_ID, USER_ID, true));

        // toggleLike은 RDB를 직접 건드리면 안 된다 (SQS Worker의 syncToRdb에만 위임)
        verifyNoInteractions(postLikeMapper);
        verify(postService, never()).increaseLikeCount(any());
        verify(postService, never()).decreaseLikeCount(any());
    }

    @Test
    void toggleLike_whenUnliking_returnsLikedFalse() {
        given(postService.getPostOrThrow(POST_ID)).willReturn(new Post());
        given(redisTemplate.execute(eq(toggleLikeScript), anyList(), any()))
                .willReturn(List.of(0L, 3L));

        LikeToggleResponse response = postLikeService.toggleLike(POST_ID, USER_ID);

        assertThat(response.getIsLiked()).isFalse();
        assertThat(response.getLikeCount()).isEqualTo(3L);
        verify(eventPublisher).publish(new PostLikeEvent(POST_ID, USER_ID, false));
    }

    @Test
    void toggleLike_whenPostNotFound_throwsAndSkipsRedisAndSqs() {
        given(postService.getPostOrThrow(POST_ID))
                .willThrow(new BusinessException(ErrorCode.POST_NOT_FOUND));

        assertThrows(BusinessException.class, () -> postLikeService.toggleLike(POST_ID, USER_ID));

        verifyNoInteractions(redisTemplate);
        verifyNoInteractions(eventPublisher);
    }

    // ---------- getLikers ----------

    @Test
    void getLikers_whenMoreResultsExist_returnsHasNextTrueWithNextCursor() {
        given(postService.getPostOrThrow(POST_ID)).willReturn(new Post());
        // size=2 요청 -> size+1(3)개를 fetch. 마지막 3번째가 "다음 페이지 있음"의 증거로 잘려나가야 한다.
        given(postLikeMapper.selectLikersByPost(POST_ID, null, 3))
                .willReturn(List.of(likerOf(103L), likerOf(102L), likerOf(101L)));

        CursorResponse<PostLikerResponse> result = postLikeService.getLikers(POST_ID, null, 2);

        assertThat(result.getItems()).hasSize(2);
        assertThat(result.isHasNext()).isTrue();
        assertThat(result.getNextCursor()).isEqualTo(102L); // 잘리기 전 마지막(2번째) 항목의 likeId
    }

    @Test
    void getLikers_whenResultsFitInPage_returnsHasNextFalseWithNullCursor() {
        given(postService.getPostOrThrow(POST_ID)).willReturn(new Post());
        given(postLikeMapper.selectLikersByPost(POST_ID, null, 3))
                .willReturn(List.of(likerOf(101L)));

        CursorResponse<PostLikerResponse> result = postLikeService.getLikers(POST_ID, null, 2);

        assertThat(result.getItems()).hasSize(1);
        assertThat(result.isHasNext()).isFalse();
        assertThat(result.getNextCursor()).isNull();
    }

    @Test
    void getLikers_whenPostNotFound_throws() {
        given(postService.getPostOrThrow(POST_ID))
                .willThrow(new BusinessException(ErrorCode.POST_NOT_FOUND));

        assertThrows(BusinessException.class, () -> postLikeService.getLikers(POST_ID, null, 2));

        verifyNoInteractions(postLikeMapper);
    }

    // ---------- getLikedPosts ----------

    @Test
    void getLikedPosts_whenUserExists_returnsLikedPosts() {
        given(userService.getUser(USER_ID)).willReturn(null); // 존재 확인만 하면 되므로 반환값 자체는 안 씀
        given(postLikeMapper.selectLikedPostsByUser(USER_ID, null, 3))
                .willReturn(List.of(likedPostOf(11L), likedPostOf(10L)));

        CursorResponse<LikedPostResponse> result = postLikeService.getLikedPosts(USER_ID, null, 2);

        assertThat(result.getItems()).hasSize(2);
        assertThat(result.isHasNext()).isFalse();
        assertThat(result.getNextCursor()).isNull();
    }

    @Test
    void getLikedPosts_whenUserNotFound_throwsAndSkipsMapper() {
        given(userService.getUser(USER_ID))
                .willThrow(new BusinessException(ErrorCode.USER_NOT_FOUND));

        assertThrows(BusinessException.class, () -> postLikeService.getLikedPosts(USER_ID, null, 2));

        verifyNoInteractions(postLikeMapper);
    }

    // ---------- syncToRdb (SQS Worker가 호출하는 RDB 반영 로직) ----------

    @Test
    void syncToRdb_whenLiked_insertsAndIncreasesLikeCount() {
        PostLikeEvent event = new PostLikeEvent(POST_ID, USER_ID, true);

        postLikeService.syncToRdb(event);

        verify(postLikeMapper).insertLikeIfAbsent(argThat(like ->
                like.getPostId().equals(POST_ID) && like.getUserId().equals(USER_ID)));
        verify(postService).increaseLikeCount(POST_ID);
        verify(postLikeMapper, never()).deleteLike(any(), any());
        verify(postService, never()).decreaseLikeCount(any());
    }

    @Test
    void syncToRdb_whenUnliked_deletesAndDecreasesLikeCount() {
        PostLikeEvent event = new PostLikeEvent(POST_ID, USER_ID, false);

        postLikeService.syncToRdb(event);

        verify(postLikeMapper).deleteLike(POST_ID, USER_ID);
        verify(postService).decreaseLikeCount(POST_ID);
        verify(postLikeMapper, never()).insertLikeIfAbsent(any());
        verify(postService, never()).increaseLikeCount(any());
    }

    // ---------- 테스트 데이터 헬퍼 ----------

    private PostLikerResponse likerOf(Long likeId) {
        PostLikerResponse response = new PostLikerResponse();
        response.setLikeId(likeId);
        response.setUserId(likeId); // 테스트용 임의값, 값 자체는 검증 대상이 아님
        response.setNickname("user-" + likeId);
        return response;
    }

    private LikedPostResponse likedPostOf(Long likeId) {
        LikedPostResponse response = new LikedPostResponse();
        response.setLikeId(likeId);
        response.setPostId(likeId);
        return response;
    }
}
