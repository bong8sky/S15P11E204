package com.helloworld.domain.post.service;

import com.helloworld.domain.follow.service.FollowService;
import com.helloworld.domain.like.service.PostLikeQueryService;
import com.helloworld.domain.like.service.PostLikeQueryService.PostLikeStatus;
import com.helloworld.domain.post.dto.response.FeedItemResponse;
import com.helloworld.domain.post.dto.response.FeedListResponse;
import com.helloworld.domain.post.dto.response.PostDetailAuthorResponse;
import com.helloworld.domain.post.dto.response.PostDetailResponse;
import com.helloworld.domain.post.entity.PostMedia;
import com.helloworld.domain.post.mapper.PostMapper;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * PostService 메인 피드 조회 단위 테스트.
 * Mapper·FollowService·PostLikeQueryService는 목으로 대체하고 조합 로직만 검증한다.
 */
@ExtendWith(MockitoExtension.class)
class PostServiceTest {

    private static final Long ME = 1L;

    @Mock
    private PostMapper postMapper;

    @Mock
    private FollowService followService;

    @Mock
    private PostLikeQueryService postLikeQueryService;

    @InjectMocks
    private PostService postService;

    @Test
    @DisplayName("팔로잉이 있으면 팔로잉 기반 조회로 피드를 만들고 좋아요·이미지를 채운다")
    void followingFeed() {
        given(followService.getFollowingUserIds(ME)).willReturn(List.of(2L, 3L));
        given(postMapper.selectFeedByFollowing(eq(List.of(2L, 3L)), isNull(), eq(11)))
                .willReturn(new ArrayList<>(List.of(feedItem(50L), feedItem(49L))));
        given(postMapper.selectPostImages(List.of(50L, 49L)))
                .willReturn(List.of(image(50L, "a.jpg"), image(50L, "b.jpg")));
        given(postLikeQueryService.getLikeStatuses(List.of(50L, 49L), ME))
                .willReturn(Map.of(50L, new PostLikeStatus(true, 7L)));

        FeedListResponse res = postService.getFeed(ME, null, 10);

        assertThat(res.getFeeds()).hasSize(2);

        FeedItemResponse first = res.getFeeds().get(0);
        assertThat(first.getPostId()).isEqualTo(50L);
        assertThat(first.getImageUrls()).containsExactly("a.jpg", "b.jpg");
        assertThat(first.getLikeCount()).isEqualTo(7L);
        assertThat(first.getIsLiked()).isTrue();

        // 좋아요/이미지 없는 글은 0 / false / 빈 배열
        FeedItemResponse second = res.getFeeds().get(1);
        assertThat(second.getLikeCount()).isEqualTo(0L);
        assertThat(second.getIsLiked()).isFalse();
        assertThat(second.getImageUrls()).isEmpty();

        assertThat(res.getPageInfo().getHasNext()).isFalse();
        assertThat(res.getPageInfo().getNextCursor()).isNull();
    }

    @Test
    @DisplayName("팔로잉이 0명이면 전체 공개 피드로 폴백한다")
    void fallbackFeedForNewUser() {
        given(followService.getFollowingUserIds(ME)).willReturn(List.of());
        given(postMapper.selectPublicFeed(isNull(), eq(11), eq(ME)))
                .willReturn(new ArrayList<>(List.of(feedItem(9L))));
        given(postMapper.selectPostImages(List.of(9L))).willReturn(List.of());
        given(postLikeQueryService.getLikeStatuses(List.of(9L), ME)).willReturn(Map.of());

        FeedListResponse res = postService.getFeed(ME, null, 10);

        assertThat(res.getFeeds()).hasSize(1);
        verify(postMapper, never()).selectFeedByFollowing(any(), any(), anyInt());
    }

    @Test
    @DisplayName("size+1개가 오면 has_next=true, 마지막 1개를 잘라내고 next_cursor를 채운다")
    void hasNextTrimsAndSetsCursor() {
        given(followService.getFollowingUserIds(ME)).willReturn(List.of(2L));
        // size=2 인데 3개 반환 → 다음 페이지 있음
        given(postMapper.selectFeedByFollowing(eq(List.of(2L)), isNull(), eq(3)))
                .willReturn(new ArrayList<>(List.of(feedItem(30L), feedItem(29L), feedItem(28L))));
        given(postMapper.selectPostImages(List.of(30L, 29L))).willReturn(List.of());
        given(postLikeQueryService.getLikeStatuses(List.of(30L, 29L), ME)).willReturn(Map.of());

        FeedListResponse res = postService.getFeed(ME, null, 2);

        assertThat(res.getFeeds()).extracting(FeedItemResponse::getPostId).containsExactly(30L, 29L);
        assertThat(res.getPageInfo().getHasNext()).isTrue();
        assertThat(res.getPageInfo().getNextCursor()).isEqualTo(29L);
    }

    @Test
    @DisplayName("상세: 공개 글이면 파생값을 채우고 조회수를 1 증가시킨다")
    void detailSuccess() {
        given(postMapper.selectPostDetail(100L)).willReturn(detail(100L, 5L, true, 10));
        given(postMapper.selectPostTechStacks(100L)).willReturn(List.of("Spring", "Redis"));
        given(postMapper.selectPostImages(List.of(100L))).willReturn(List.of(image(100L, "u1.png")));
        given(postLikeQueryService.getLikeStatuses(List.of(100L), ME))
                .willReturn(Map.of(100L, new PostLikeStatus(true, 9L)));
        given(followService.isFollowing(ME, 5L)).willReturn(true);

        PostDetailResponse r = postService.getPostDetail(ME, 100L);

        assertThat(r.getTechStacks()).containsExactly("Spring", "Redis");
        assertThat(r.getImageUrls()).containsExactly("u1.png");
        assertThat(r.getLikeCount()).isEqualTo(9L);
        assertThat(r.getIsLiked()).isTrue();
        assertThat(r.getViewCount()).isEqualTo(11); // 10 + 1
        assertThat(r.getAuthor().getIsFollowing()).isTrue();
        verify(postMapper).increaseViewCount(100L);
    }

    @Test
    @DisplayName("상세: 없는 게시물이면 POST_NOT_FOUND, 조회수도 안 올린다")
    void detailNotFound() {
        given(postMapper.selectPostDetail(100L)).willReturn(null);

        assertThatThrownBy(() -> postService.getPostDetail(ME, 100L))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.POST_NOT_FOUND);

        verify(postMapper, never()).increaseViewCount(100L);
    }

    @Test
    @DisplayName("상세: 비공개 글을 작성자가 아닌 사람이 보면 POST_FORBIDDEN")
    void detailPrivateForbidden() {
        given(postMapper.selectPostDetail(100L)).willReturn(detail(100L, 5L, false, 10)); // 작성자 5, 조회자 ME(1)

        assertThatThrownBy(() -> postService.getPostDetail(ME, 100L))
                .isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode())
                .isEqualTo(ErrorCode.POST_FORBIDDEN);

        verify(postMapper, never()).increaseViewCount(100L);
    }

    @Test
    @DisplayName("상세: 비공개 글이라도 작성자 본인은 열람 가능")
    void detailPrivateOwnerAllowed() {
        given(postMapper.selectPostDetail(100L)).willReturn(detail(100L, ME, false, 10)); // 작성자 == ME
        given(postMapper.selectPostTechStacks(100L)).willReturn(List.of());
        given(postMapper.selectPostImages(List.of(100L))).willReturn(List.of());
        given(postLikeQueryService.getLikeStatuses(List.of(100L), ME)).willReturn(Map.of());
        given(followService.isFollowing(ME, ME)).willReturn(false);

        PostDetailResponse r = postService.getPostDetail(ME, 100L);

        assertThat(r.getViewCount()).isEqualTo(11);
        verify(postMapper).increaseViewCount(100L);
    }

    /* ===================== 픽스처 ===================== */

    private PostDetailResponse detail(long postId, long authorId, boolean isPublic, int viewCount) {
        PostDetailAuthorResponse author = new PostDetailAuthorResponse();
        author.setUserId(authorId);
        PostDetailResponse d = new PostDetailResponse();
        d.setPostId(postId);
        d.setAuthor(author);
        d.setIsPublic(isPublic);
        d.setViewCount(viewCount);
        return d;
    }

    private FeedItemResponse feedItem(long postId) {
        FeedItemResponse item = new FeedItemResponse();
        item.setPostId(postId);
        item.setContent("content-" + postId);
        item.setCommentCount(0);
        return item;
    }

    private PostMedia image(long postId, String url) {
        PostMedia media = new PostMedia();
        media.setPostId(postId);
        media.setMediaUrl(url);
        return media;
    }
}
