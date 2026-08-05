import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '@/api/errors'
import { IMAGE_ACCEPT, validateImageFile } from '@/api/files'
import Modal from '@/components/Modal'
import { useAnalyzeProject, useSubmitPost } from '../hooks'
import type { UploadTarget } from '../hooks'
import GithubRepoPicker from './GithubRepoPicker'
import type { GithubRepo, PostType } from '../types'

/**
 * 게시물 작성 모달.
 *
 * URL을 주지 않는다 — 뒤로가기로 작성 중인 내용이 날아가는 게 더 나쁘기 때문.
 * 그래서 라우트가 아니라 AppLayout의 로컬 상태로 연다.
 *
 * PROJECT는 GitHub 저장소를 선택하면 분석 API가 기술 스택 태그와 본문(README)을
 * 자동으로 채운다 (사용자가 수정한 값이 그대로 저장됨 — 명세 확정). 이미지는 파일 선택 후
 * 게시 확정 시에만 업로드한다 (시퀀스의 Orphan File 방지 흐름).
 * 업로드(POST /api/files)는 실제 백엔드가 붙었다(feature/be-file-upload → MinIO).
 * 저장소 목록·분석 API는 아직 백엔드 미구현이라 msw 목으로 동작한다.
 * 수정(PATCH /api/posts/{post_id})도 백엔드 미구현이라 지금은 작성 전용이다.
 * AI 요약은 이 화면이 아니라 게시글 상세에서 동작한다 (2026-07-27 확정).
 */

/** 백엔드 schema.sql의 github_url·project_link VARCHAR(500)과 같은 값. 서버 측 길이 검증이 없어 초과분은 500 에러로 돌아온다. */
const MAX_URL_LENGTH = 500
/** 백엔드 schema.sql의 tags.tag_name VARCHAR(50)과 같은 값. */
const MAX_TAG_LENGTH = 50

const inputClassName = 'border-line rounded-lg border px-3 py-2 text-sm'
const addButtonClassName =
  'border-line hover:bg-surface-muted shrink-0 rounded-lg border px-3 py-2 text-sm whitespace-nowrap disabled:opacity-50'

/** 선택한 파일 + 미리보기 objectURL 쌍. URL은 제거·언마운트 시 revoke한다. 업로드에 성공하면 uploadedUrl이 기록된다. */
interface PickedImage extends UploadTarget {
  previewUrl: string
}

function pickImage(file: File): PickedImage {
  return { file, previewUrl: URL.createObjectURL(file) }
}

/** 분석 응답의 태그 정리 — trim·빈 값·자체 중복·길이 초과 제거 (addTag와 같은 기준). */
function sanitizeTags(tags: string[]): string[] {
  const result: string[] = []
  for (const raw of tags) {
    const tag = raw.trim()
    if (tag.length === 0 || tag.length > MAX_TAG_LENGTH || result.includes(tag))
      continue
    result.push(tag)
  }
  return result
}

export default function PostComposerModal({ onClose }: { onClose: () => void }) {
  const [postType, setPostType] = useState<PostType>('PROJECT')
  const [content, setContent] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [deployUrl, setDeployUrl] = useState('')
  const [techStacks, setTechStacks] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [thumbnail, setThumbnail] = useState<PickedImage | null>(null)
  const [images, setImages] = useState<PickedImage[]>([])
  const [isRepoPickerOpen, setRepoPickerOpen] = useState(false)
  const [analyzeNotice, setAnalyzeNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const { mutate: submitPost, isPending: isSubmitting } = useSubmitPost()
  const {
    mutate: analyze,
    isPending: isAnalyzing,
    reset: resetAnalyze,
  } = useAnalyzeProject()

  // 진행 중 분석 응답 무효화용 시퀀스 — 탭 전환(resetForm)마다 올려 이전 응답을 버린다.
  // 모달은 탭을 바꿔도 마운트가 유지되므로, 가드가 없으면 뒤늦은 onSuccess가
  // 방금 초기화한 다른 탭의 폼을 README·태그로 다시 채운다.
  const analyzeSeqRef = useRef(0)
  // 직전 분석이 자동 입력한 값 — 저장소를 다시 고르면 이 값들만 새 결과로 교체하고,
  // 사용자가 직접 쓴 본문·태그는 건드리지 않는다.
  const lastAutoAnalysisRef = useRef<{ readme: string; tags: string[] }>({
    readme: '',
    tags: [],
  })

  const hasDraft =
    content.trim().length > 0 ||
    githubUrl.trim().length > 0 ||
    deployUrl.trim().length > 0 ||
    techStacks.length > 0 ||
    thumbnail !== null ||
    images.length > 0

  // 카드뉴스는 이미지가 본문이나 마찬가지라 최소 1장을 요구한다.
  const canSubmit =
    content.trim().length > 0 &&
    (postType === 'PROJECT' || images.length > 0)

  const requestClose = useCallback(() => {
    // 게시 진행 중엔 닫지 않는다 — 사용자 모르게 게시가 성공(유령 게시물)하거나
    // 실패(에러 미표시)로 갈리는 걸 막는다.
    if (isSubmitting) return
    if (hasDraft && !window.confirm('작성 중인 내용이 사라집니다. 닫을까요?'))
      return
    onClose()
  }, [isSubmitting, hasDraft, onClose])

  // 언마운트 시 남아 있는 미리보기 objectURL을 모두 해제한다.
  const previewsRef = useRef<PickedImage[]>([])
  previewsRef.current = thumbnail ? [thumbnail, ...images] : images
  useEffect(
    () => () => {
      for (const image of previewsRef.current) URL.revokeObjectURL(image.previewUrl)
    },
    [],
  )

  /** 탭 전환 시 모든 입력을 초기화한다 (전체 초기화로 확정). 미리보기 objectURL도 함께 해제. */
  function resetForm() {
    // 진행 중인 저장소 분석 응답이 초기화된 폼을 다시 채우지 못하게 무효화한다.
    analyzeSeqRef.current += 1
    lastAutoAnalysisRef.current = { readme: '', tags: [] }
    resetAnalyze()
    if (thumbnail) URL.revokeObjectURL(thumbnail.previewUrl)
    for (const image of images) URL.revokeObjectURL(image.previewUrl)
    setContent('')
    setGithubUrl('')
    setDeployUrl('')
    setTechStacks([])
    setTagInput('')
    setThumbnail(null)
    setImages([])
    setRepoPickerOpen(false)
    setAnalyzeNotice('')
    setErrorMessage('')
  }

  function runAnalyze(url: string) {
    setAnalyzeNotice('')
    const seq = ++analyzeSeqRef.current
    analyze(
      { github_url: url },
      {
        onSuccess: (data) => {
          if (seq !== analyzeSeqRef.current) return // 탭 전환 등으로 무효화된 응답
          const prevAuto = lastAutoAnalysisRef.current
          const incoming = sanitizeTags(data.tech_stacks)
          // 이전 저장소가 자동으로 넣은 태그는 새 결과로 교체하고, 사용자 수동 태그만 유지한다.
          setTechStacks((prev) => {
            const manual = prev.filter((tag) => !prevAuto.tags.includes(tag))
            return [...manual, ...incoming.filter((tag) => !manual.includes(tag))]
          })
          // 본문도 마찬가지 — 손대지 않은 자동 README만 새 README로 교체한다.
          setContent((prev) =>
            prev.trim() && prev !== prevAuto.readme ? prev : data.readme,
          )
          lastAutoAnalysisRef.current = { readme: data.readme, tags: incoming }
        },
        onError: () => {
          if (seq !== analyzeSeqRef.current) return
          setAnalyzeNotice('저장소 분석에 실패했습니다. 직접 입력해주세요.')
        },
      },
    )
  }

  function handleRepoSelect(repo: GithubRepo) {
    setGithubUrl(repo.html_url)
    setRepoPickerOpen(false)
    runAnalyze(repo.html_url)
  }

  function handleThumbnailChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 change가 나가게 리셋
    if (!file) return
    // 서버 제약(5MB·jpg/png/webp/gif)을 고르는 즉시 확인한다 — 게시 버튼을 누른 뒤
    // 업로드 단계에서 실패하면 작성하던 흐름이 통째로 끊긴다.
    const invalidReason = validateImageFile(file)
    if (invalidReason) {
      setErrorMessage(invalidReason)
      return
    }
    setErrorMessage('')
    if (thumbnail) URL.revokeObjectURL(thumbnail.previewUrl)
    setThumbnail(pickImage(file))
  }

  function removeThumbnail() {
    if (!thumbnail) return
    URL.revokeObjectURL(thumbnail.previewUrl)
    setThumbnail(null)
  }

  function handleImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    // FileList는 라이브 객체다 — value를 리셋하면 이미 받아둔 참조까지 비워지므로
    // 리셋 전에 배열로 복사해야 한다.
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return
    // 여러 장을 한 번에 고를 수 있어, 문제 있는 것만 빼고 나머지는 받아준다
    // (한 장 때문에 전부 다시 고르게 하지 않는다).
    const rejected = files.filter((file) => validateImageFile(file) !== null)
    const accepted = files.filter((file) => validateImageFile(file) === null)
    setErrorMessage(
      rejected.length > 0
        ? `${rejected.length}장은 제외했어요 — 이미지 5MB 이하(jpg, png, webp, gif)만 올릴 수 있어요.`
        : '',
    )
    if (accepted.length === 0) return
    setImages((prev) => [...prev, ...accepted.map(pickImage)])
  }

  function removeImage(index: number) {
    URL.revokeObjectURL(images[index].previewUrl)
    setImages(images.filter((_, i) => i !== index))
  }

  /** 배열 순서 = 노출 순서(display_order)라서 순서 이동이 곧 순서 지정이다. */
  function moveImage(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= images.length) return
    const next = [...images]
    ;[next[index], next[target]] = [next[target], next[index]]
    setImages(next)
  }

  function addTag() {
    const tag = tagInput.trim()
    // 중복 태그는 서버 uk_post_tags UNIQUE 제약에 걸려 500이 나므로 추가 단계에서 막는다.
    if (tag.length === 0 || tag.length > MAX_TAG_LENGTH || techStacks.includes(tag))
      return
    setTechStacks([...techStacks, tag])
    setTagInput('')
  }

  /** 태그 입력의 Enter를 추가 동작으로 돌린다. IME 조합 중 Enter는 무시. */
  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (!e.nativeEvent.isComposing) addTag()
  }

  /**
   * 한 줄 입력(GitHub URL 등)의 Enter가 HTML 암묵 제출로 새서 게시되지 않게
   * form 레벨에서 막는다. textarea 줄바꿈·버튼 활성화·파일 선택 열기는 그대로 둔다.
   */
  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (
      e.key === 'Enter' &&
      e.target instanceof HTMLInputElement &&
      e.target.type !== 'file'
    )
      e.preventDefault()
  }

  /** 업로드 성공한 파일의 URL을 폼 상태에 기록한다 — 게시 재시도 시 재업로드(고아 파일)를 막는다. */
  function markUploaded(target: UploadTarget, url: string) {
    setThumbnail((prev) =>
      prev && prev.file === target.file ? { ...prev, uploadedUrl: url } : prev,
    )
    setImages((prev) =>
      prev.map((image) =>
        image.file === target.file ? { ...image, uploadedUrl: url } : image,
      ),
    )
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isSubmitting) return
    setErrorMessage('')
    // 서버는 post_type별 필드를 구분하지 않고 온 것을 전부 저장하므로,
    // 현재 탭에 맞는 필드만 담아 보낸다 (탭 전환 시 폼이 초기화되지만 이중 방어).
    submitPost(
      postType === 'PROJECT'
        ? {
            base: {
              post_type: 'PROJECT',
              content,
              github_url: githubUrl.trim() || undefined,
              deploy_url: deployUrl.trim() || undefined,
              tech_stacks: techStacks.length > 0 ? techStacks : undefined,
            },
            thumbnail: thumbnail ?? undefined,
            onUploaded: markUploaded,
          }
        : {
            base: {
              post_type: 'CARD_NEWS',
              content,
              tech_stacks: techStacks.length > 0 ? techStacks : undefined,
            },
            images,
            onUploaded: markUploaded,
          },
      {
        onSuccess: () => onClose(),
        onError: (error) =>
          setErrorMessage(getErrorMessage(error, '게시물 등록에 실패했습니다.')),
      },
    )
  }

  return (
    <Modal
      onClose={requestClose}
      label="게시물 작성"
      className="max-h-[90vh] max-w-lg overflow-y-auto"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-ink text-[19px] font-bold tracking-[-0.02em]">게시물 작성</h2>
      </div>

      <div className="border-line mt-4 flex gap-1 rounded-lg border p-1">
        {(['PROJECT', 'CARD_NEWS'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              if (type === postType || isSubmitting) return
              // 닫기와 동일한 초안 보호 — 탭 미스클릭 한 번에 작성물이 날아가지 않게.
              if (
                hasDraft &&
                !window.confirm('탭을 바꾸면 작성 중인 내용이 사라집니다. 계속할까요?')
              )
                return
              setPostType(type)
              resetForm()
            }}
            className={[
              'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              postType === type
                ? 'bg-brand text-white'
                : 'text-ink-muted hover:bg-surface-muted',
            ].join(' ')}
          >
            {type === 'PROJECT' ? '프로젝트' : '카드뉴스'}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        onKeyDown={handleFormKeyDown}
        className="mt-5 flex flex-col gap-4"
      >
        {postType === 'PROJECT' ? (
          <>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="githubUrl"
                className="text-ink-muted text-sm font-medium"
              >
                GitHub 저장소 — 선택하면 기술 스택과 본문(README)이 자동 입력됩니다
              </label>
              <div className="flex gap-2">
                <input
                  id="githubUrl"
                  type="url"
                  maxLength={MAX_URL_LENGTH}
                  placeholder="https://github.com/..."
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className={`${inputClassName} flex-1`}
                />
                <button
                  type="button"
                  onClick={() => setRepoPickerOpen((open) => !open)}
                  className={addButtonClassName}
                >
                  저장소 선택
                </button>
              </div>
              {isRepoPickerOpen && (
                <GithubRepoPicker onSelect={handleRepoSelect} />
              )}
              {isAnalyzing && (
                <p className="text-ink-subtle text-sm">
                  저장소 분석 중... 기술 스택과 본문을 채우고 있습니다.
                </p>
              )}
              {analyzeNotice && (
                <p className="text-danger text-sm">{analyzeNotice}</p>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-ink-muted text-sm font-medium">
                썸네일 이미지 (선택)
              </span>
              {thumbnail ? (
                <div className="flex items-center gap-3">
                  <img
                    src={thumbnail.previewUrl}
                    alt="썸네일 미리보기"
                    className="border-line h-20 w-20 rounded-lg border object-cover"
                  />
                  <button
                    type="button"
                    onClick={removeThumbnail}
                    className="text-ink-subtle hover:text-danger text-sm"
                  >
                    제거
                  </button>
                </div>
              ) : (
                <label
                  className={`${addButtonClassName} focus-within:ring-brand cursor-pointer self-start focus-within:ring-2`}
                >
                  이미지 선택
                  {/* display:none(hidden)은 포커스 순서에서 빠진다 — sr-only로 숨겨 키보드 접근을 유지한다. */}
                  <input
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={handleThumbnailChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="deployUrl"
                className="text-ink-muted text-sm font-medium"
              >
                배포 URL (선택) — iframe 라이브 데모용
              </label>
              <input
                id="deployUrl"
                type="url"
                maxLength={MAX_URL_LENGTH}
                placeholder="https://my-app.vercel.app"
                value={deployUrl}
                onChange={(e) => setDeployUrl(e.target.value)}
                className={inputClassName}
              />
            </div>

          </>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="text-ink-muted text-sm font-medium">
              이미지 — 위에서부터 순서대로 노출
            </span>
            <label
              className={`${addButtonClassName} focus-within:ring-brand cursor-pointer self-start focus-within:ring-2`}
            >
              이미지 추가
              {/* display:none(hidden)은 포커스 순서에서 빠진다 — sr-only로 숨겨 키보드 접근을 유지한다. */}
              <input
                type="file"
                accept={IMAGE_ACCEPT}
                multiple
                onChange={handleImagesChange}
                className="sr-only"
              />
            </label>
            {images.length === 0 ? (
              <p className="text-ink-subtle text-xs">
                이미지를 1장 이상 추가해야 게시할 수 있습니다.
              </p>
            ) : (
              <ul className="mt-1 flex flex-col gap-2">
                {images.map((image, index) => (
                  <li key={image.previewUrl} className="flex items-center gap-2">
                    <span className="text-ink-subtle w-4 shrink-0 text-right font-mono text-xs">
                      {index + 1}
                    </span>
                    <img
                      src={image.previewUrl}
                      alt={`${index + 1}번째 이미지 미리보기`}
                      className="border-line h-14 w-14 shrink-0 rounded-lg border object-cover"
                    />
                    <span className="text-ink-muted min-w-0 flex-1 truncate text-sm">
                      {image.file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => moveImage(index, -1)}
                      disabled={index === 0}
                      aria-label={`${index + 1}번째 이미지 위로`}
                      className="text-ink-subtle hover:text-ink shrink-0 text-sm disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(index, 1)}
                      disabled={index === images.length - 1}
                      aria-label={`${index + 1}번째 이미지 아래로`}
                      className="text-ink-subtle hover:text-ink shrink-0 text-sm disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`${index + 1}번째 이미지 삭제`}
                      className="text-ink-subtle hover:text-danger shrink-0 text-sm"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="content" className="text-ink-muted text-sm font-medium">
            본문 (Markdown)
          </label>
          <textarea
            id="content"
            required
            rows={5}
            placeholder="내용을 입력해주세요"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`${inputClassName} resize-y`}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="tagInput" className="text-ink-muted text-sm font-medium">
            기술 스택 태그
          </label>
          <div className="flex gap-2">
            <input
              id="tagInput"
              type="text"
              maxLength={MAX_TAG_LENGTH}
              placeholder="입력 후 Enter (예: React)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              className={`${inputClassName} flex-1`}
            />
            <button
              type="button"
              onClick={addTag}
              disabled={tagInput.trim().length === 0}
              className={addButtonClassName}
            >
              추가
            </button>
          </div>
          {techStacks.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {techStacks.map((tag) => (
                <span
                  key={tag}
                  className="bg-surface-muted text-ink-muted flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() =>
                      setTechStacks(techStacks.filter((t) => t !== tag))
                    }
                    aria-label={`${tag} 태그 삭제`}
                    className="hover:text-danger"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {errorMessage && <p className="text-danger text-sm">{errorMessage}</p>}

        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={requestClose}
            className="text-ink-muted hover:text-ink rounded-lg px-4 py-2 text-sm"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={!canSubmit || isSubmitting}
            className="bg-brand hover:bg-brand-hover rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
          >
            {isSubmitting ? '게시 중...' : '게시'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
