package com.helloworld.domain.post.service;

import com.helloworld.domain.post.dto.request.PostCreateRequest;
import com.helloworld.domain.post.dto.response.PostCreateResponse;
import com.helloworld.domain.post.entity.Post;
import com.helloworld.domain.post.entity.PostMedia;
import com.helloworld.domain.post.mapper.PostMapper;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

/**
 * 게시물 비즈니스 로직 (서비스 계층).
 *
 * [학습 포인트] 왜 트랜잭션을 Service에 두는가?
 *  - 게시물 생성은 posts / post_medias / post_tags 등 여러 테이블 INSERT가 "모두 성공하거나
 *    모두 실패"해야 한다(원자성). 중간에 예외가 나면 앞선 INSERT도 롤백되어야 데이터가 깨지지 않는다.
 *  - @Transactional을 이 메서드에 붙이면, 메서드가 정상 종료하면 커밋 / RuntimeException이 터지면 롤백.
 *  - 이 경계를 Controller/Mapper가 아니라 "여러 Mapper 호출을 조율하는 Service"에 두는 이유가 이것.
 *
 * [주의] @Transactional은 스프링 AOP 프록시로 동작한다 → 같은 클래스 내부 메서드 호출(self-invocation)엔
 *        적용되지 않는다. 아래 saveImages/saveTechStacks는 private 헬퍼일 뿐, 이미 createPost의
 *        트랜잭션 안에서 실행되므로 문제없다(별도 @Transactional 불필요).
 */
@Service
@RequiredArgsConstructor
public class PostService {

    private final PostMapper postMapper;

    /**
     * 게시물 생성 (본문 + 이미지 + 기술스택 태그를 한 트랜잭션에 저장).
     *
     * @param userId  작성자 id (컨트롤러가 인증 토큰에서 추출해 전달)
     * @param request 게시물 생성 요청 DTO
     * @return 생성된 게시물 id를 담은 응답 DTO
     */
    @Transactional
    public PostCreateResponse createPost(Long userId, PostCreateRequest request) {
        // 1) 게시물 본문 저장 (deploy_url→project_link, summary→ai_summary 매핑)
        Post post = Post.builder()
                .userId(userId)
                .postType(request.getPostType())
                .content(request.getContent())
                .thumbnailUrl(request.getThumbnailUrl())
                .githubUrl(request.getGithubUrl())
                .projectLink(request.getDeployUrl())
                .aiSummary(request.getSummary())
                .build();
        // [학습 포인트] INSERT 후 자동 생성된 PK(post_id) 회수
        //  - MyBatis의 useGeneratedKeys 설정(XML 참고)이 DB의 AUTO_INCREMENT 값을
        //    방금 넘긴 post 객체의 postId 필드에 다시 채워준다. 그래서 아래서 바로 꺼내 쓸 수 있다.
        postMapper.insertPost(post);

        Long postId = post.getPostId();

        // 2) 이미지(카드뉴스) 저장 → post_medias
        saveImages(postId, request.getImageUrls());

        // 3) 기술 스택 저장 → tags(find-or-create) + post_tags
        saveTechStacks(postId, request.getTechStacks());

        return PostCreateResponse.of(postId);
    }

    /**
     * 게시물 단건 조회 (없으면 예외).
     * 다른 도메인(좋아요 등)이 "게시물이 실제로 존재하는지"를 확인할 때 이걸 쓴다.
     * (Controller가 아니라 Service끼리 호출하므로 계층 규약 위반 아님)
     */
    @Transactional(readOnly = true)
    public Post getPostOrThrow(Long postId) {
        return postMapper.selectById(postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.POST_NOT_FOUND));
    }

    /**
     * image_urls를 순번과 함께 post_medias(IMAGE)로 저장.
     *
     * <p>빈 문자열을 걸러내는 이유: 그대로 넣으면 media_url이 빈 값인 행이 생겨
     * 목록에서 깨진 이미지로 보인다. 걸러낸 뒤 순번을 다시 매겨 display_order에
     * 구멍이 생기지 않게 한다(0,1,2...). 기술스택 저장도 같은 방식으로 빈 값을 건너뛴다.
     *
     * <p><b>걸러내는 판정은 요청 검증과 같은 {@code StringUtils.hasText}다</b>
     * ({@code PostCreateRequest.isCardNewsImageValid}). 같은 술어를 쓰기 때문에
     * "카드뉴스 검증은 통과했는데 저장할 이미지가 없다"가 나올 수 없다.
     * 한쪽 판정만 바꾸면 그 대응이 깨지므로 두 곳을 함께 고쳐야 한다.
     */
    private void saveImages(Long postId, List<String> imageUrls) {
        if (CollectionUtils.isEmpty(imageUrls)) {
            return;
        }
        List<PostMedia> medias = new ArrayList<>();
        int order = 0;
        for (String url : imageUrls) {
            if (!StringUtils.hasText(url)) {
                continue;
            }
            medias.add(PostMedia.builder()
                    .postId(postId)
                    .mediaType("IMAGE")
                    .mediaUrl(url.trim())
                    .displayOrder(order++)
                    .build());
        }
        if (medias.isEmpty()) {
            return;
        }
        postMapper.insertPostMedias(medias);
    }

    /** tech_stacks를 태그로 저장(없으면 생성)하고 게시물과 연결 */
    private void saveTechStacks(Long postId, List<String> techStacks) {
        if (CollectionUtils.isEmpty(techStacks)) {
            return;
        }
        List<Long> tagIds = new ArrayList<>();
        for (String rawName : techStacks) {
            if (rawName == null || rawName.isBlank()) {
                continue;
            }
            String tagName = rawName.trim();
            postMapper.insertTagIfAbsent(tagName); // 없으면 생성, 있으면 무시
            tagIds.add(postMapper.selectTagIdByName(tagName));
        }
        if (!tagIds.isEmpty()) {
            postMapper.insertPostTags(postId, tagIds);
        }
    }
}
