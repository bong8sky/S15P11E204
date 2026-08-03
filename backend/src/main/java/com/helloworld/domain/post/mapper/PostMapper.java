package com.helloworld.domain.post.mapper;

import com.helloworld.domain.post.entity.Post;
import com.helloworld.domain.post.entity.PostMedia;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Optional;

/**
 * 게시물 DB 접근 (MyBatis). SQL은 resources/mapper/post/PostMapper.xml 에 작성.
 * namespace가 이 인터페이스 FQCN과 일치해야 한다.
 *
 * tags 는 여러 도메인이 공유하는 마스터 테이블이라, 태그 find-or-create는
 * INSERT IGNORE(중복 무시) + SELECT 로 동시성에 안전하게 처리한다.
 */
@Mapper
public interface PostMapper {

    /** 게시물 등록. 성공 시 post.postId 채워짐 */
    int insertPost(Post post);

    /** 게시물 단건 조회 (좋아요 토글 시 존재 확인 + 작성자 id 확인용) */
    Optional<Post> selectById(@Param("postId") Long postId);

    /** like_count 캐시 컬럼 +1 (Redis 정본 → RDB 비동기 반영) */
    int increaseLikeCount(@Param("postId") Long postId);

    /** like_count 캐시 컬럼 -1 (0 미만으로 내려가지 않게) */
    int decreaseLikeCount(@Param("postId") Long postId);

    /** 미디어(이미지 등) 목록 일괄 등록 */
    int insertPostMedias(@Param("medias") List<PostMedia> medias);

    /** 태그가 없으면 생성(있으면 무시). tag_type=TECH 로 저장 */
    int insertTagIfAbsent(@Param("tagName") String tagName);

    /** 태그명으로 tag_id 조회 (없으면 null) */
    Long selectTagIdByName(@Param("tagName") String tagName);

    /** 게시물-태그 연결 일괄 등록 */
    int insertPostTags(@Param("postId") Long postId, @Param("tagIds") List<Long> tagIds);
}
