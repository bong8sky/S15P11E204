package com.helloworld.domain.like.service;

import com.helloworld.domain.like.mapper.PostLikeMapper;
import com.helloworld.domain.like.messaging.PostLikeEvent;
import com.helloworld.domain.post.service.PostService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * Redis 정본을 RDB에 반영하는 로직 검증.
 *
 * 이 컴포넌트는 두 경로에서 호출된다 — SQS Worker(비동기)와 toggleLike()의 동기 폴백.
 * 두 경로가 같은 코드를 쓰므로, 반영 규칙은 여기서 한 번만 검증하면 된다.
 */
@ExtendWith(MockitoExtension.class)
class PostLikeRdbSyncerTest {

    private static final Long POST_ID = 1L;
    private static final Long USER_ID = 100L;

    @Mock
    private PostLikeMapper postLikeMapper;
    @Mock
    private PostService postService;

    @InjectMocks
    private PostLikeRdbSyncer rdbSyncer;

    @Test
    void sync_whenLiked_insertsAndIncreasesLikeCount() {
        rdbSyncer.sync(new PostLikeEvent(POST_ID, USER_ID, true));

        verify(postLikeMapper).insertLikeIfAbsent(argThat(like ->
                like.getPostId().equals(POST_ID) && like.getUserId().equals(USER_ID)));
        verify(postService).increaseLikeCount(POST_ID);
        verify(postLikeMapper, never()).deleteLike(any(), any());
        verify(postService, never()).decreaseLikeCount(any());
    }

    @Test
    void sync_whenUnliked_deletesAndDecreasesLikeCount() {
        rdbSyncer.sync(new PostLikeEvent(POST_ID, USER_ID, false));

        verify(postLikeMapper).deleteLike(POST_ID, USER_ID);
        verify(postService).decreaseLikeCount(POST_ID);
        verify(postLikeMapper, never()).insertLikeIfAbsent(any());
        verify(postService, never()).increaseLikeCount(any());
    }
}
