package com.helloworld.domain.user.service;

import com.helloworld.domain.user.dto.request.ProfileCreateRequest;
import com.helloworld.domain.user.dto.response.ProfileResponse;
import com.helloworld.domain.user.mapper.ProfileMapper;
import com.helloworld.global.exception.BusinessException;
import com.helloworld.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.util.List;

/**
 * 프로필 설정 비즈니스 로직. 트랜잭션 경계는 이 계층에만 둔다.
 *
 * 요구사항: 모든 입력이 선택(작성 내용 없어도 완료 가능).
 * 프로필 정보(닉네임/사진/한줄소개)는 users 갱신, 관심 태그는 user_interests(N:M) 교체 저장.
 */
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final ProfileMapper profileMapper;

    /** 현재 로그인 사용자의 프로필을 저장한다. */
    @Transactional
    public ProfileResponse createProfile(Long userId, ProfileCreateRequest request) {
        // 1) 닉네임이 있으면 중복 검사(본인 제외)
        if (StringUtils.hasText(request.getNickname())
                && profileMapper.existsNicknameByOther(request.getNickname(), userId)) {
            throw new BusinessException(ErrorCode.USER_DUPLICATE_NICKNAME);
        }

        // 2) 전달된 프로필 필드만 갱신 (null은 건드리지 않음)
        profileMapper.updateProfile(userId,
                request.getNickname(), request.getProfileImageUrl(), request.getIntroduce());

        // 3) 관심 태그 교체 저장 (제공된 경우에만)
        if (request.getInterestTagIds() != null) {
            saveInterests(userId, request.getInterestTagIds());
        }

        return ProfileResponse.of(userId);
    }

    /** 관심사(user_interests)를 요청 값으로 교체한다. 중복 tag_id는 제거. */
    private void saveInterests(Long userId, List<Long> rawTagIds) {
        // 중복/널 제거
        List<Long> tagIds = rawTagIds.stream()
                .filter(id -> id != null)
                .distinct()
                .toList();

        // 존재하지 않는 tag_id가 섞여 있으면 거부 (FK 오류로 인한 500 방지)
        if (!tagIds.isEmpty()) {
            int existing = profileMapper.countExistingTagIds(tagIds);
            if (existing != tagIds.size()) {
                throw new BusinessException(ErrorCode.COMMON_INVALID_PARAM, "존재하지 않는 태그가 포함되어 있습니다.");
            }
        }

        // 교체: 기존 삭제 후 재삽입
        profileMapper.deleteUserInterests(userId);
        if (!CollectionUtils.isEmpty(tagIds)) {
            profileMapper.insertUserInterests(userId, tagIds);
        }
    }
}
