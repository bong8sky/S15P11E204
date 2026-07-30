import { useMutation, useQuery } from '@tanstack/react-query'
import { uploadFile } from '@/api/files'
import { analyzeProject, createPost, getGithubRepos } from './api'
import type { PostCreateRequest } from './types'

/** 업로드할 파일 하나. 이미 업로드에 성공했다면 uploadedUrl이 있다. */
export interface UploadTarget {
  file: File
  uploadedUrl?: string
}

export interface SubmitPostInput {
  /** 업로드 URL을 제외한 요청 본문 — 파일 업로드가 끝나면 합쳐서 보낸다. */
  base: Omit<PostCreateRequest, 'thumbnail_url' | 'image_urls'>
  /** PROJECT 썸네일 (선택). */
  thumbnail?: UploadTarget
  /** CARD_NEWS 이미지 — 배열 순서가 그대로 display_order다. */
  images?: UploadTarget[]
  /** 업로드가 끝난 파일의 URL을 폼 상태로 되돌린다 — 게시 실패 후 재시도 때 같은 파일을 다시 올리지 않기 위함. */
  onUploaded: (target: UploadTarget, url: string) => void
}

/**
 * 게시물 제출 — 파일 업로드부터 생성까지 한 뮤테이션.
 * 게시 확정 시에만 업로드한다 (시퀀스의 Orphan File 방지 흐름). 업로드 성공분은
 * onUploaded로 즉시 기록되므로, createPost가 실패해도 재시도에서 재업로드하지 않는다.
 * 피드 목록 쿼리가 아직 없어 무효화할 대상이 없다. 피드 조회가 생기면
 * onSuccess에서 invalidateQueries로 목록을 갱신한다.
 */
export function useSubmitPost() {
  return useMutation({
    mutationFn: async ({ base, thumbnail, images, onUploaded }: SubmitPostInput) => {
      const uploadOnce = async (target: UploadTarget) => {
        if (target.uploadedUrl) return target.uploadedUrl
        const url = await uploadFile(target.file)
        onUploaded(target, url)
        return url
      }
      const request: PostCreateRequest = { ...base }
      if (thumbnail) request.thumbnail_url = await uploadOnce(thumbnail)
      // Promise.all은 결과 순서를 보존한다 — 배열 순서 = display_order.
      if (images) request.image_urls = await Promise.all(images.map((i) => uploadOnce(i)))
      return createPost(request)
    },
  })
}

/** 저장소 피커가 열려 있는 동안만 마운트되므로, 마운트 = 조회 시작이다. */
export function useGithubRepos() {
  return useQuery({
    queryKey: ['github', 'repos'],
    queryFn: getGithubRepos,
  })
}

export function useAnalyzeProject() {
  return useMutation({
    mutationFn: analyzeProject,
  })
}
