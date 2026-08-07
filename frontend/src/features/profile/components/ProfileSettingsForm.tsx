import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { IMAGE_ACCEPT, uploadFile, validateImageFile } from '@/api/files'
import { useCreateProfile, useTags, useUserGithub, useUserInterests, useUserProfile } from '../hooks'
import { useAuthStore } from '@/stores/useAuthStore'
import { useToastStore } from '@/stores/useToastStore'
import { getErrorMessage } from '@/api/errors'
import { redirectToGithubAuthorize } from '../github-oauth'
import GithubConnectButton from './GithubConnectButton'
import type { ApiErrorResponse } from '@/api/types'

/** 백엔드 ProfileCreateRequest의 @Size 제약과 같은 값. 한쪽만 바꾸면 조용히 어긋난다. */
const MAX_NICKNAME_LENGTH = 30
const MAX_INTRODUCE_LENGTH = 255
/** 시안 기준 상한. 서버 제약은 아니라서 넘겨도 저장은 되지만 화면이 넘친다. */
const MAX_TAGS = 12
/** 시안의 스택 이름 길이 제한. */
const MAX_TAG_LENGTH = 20
/** 입력 중 띄우는 후보 개수 상한 — 목록이 길어지면 입력창을 덮어 버린다. */
const MAX_TAG_SUGGESTIONS = 6

/** 시안(handoff ProfileEditPage)의 카드형 섹션. */
function Section({
  title,
  meta,
  children,
}: {
  title: string
  meta?: string
  children: React.ReactNode
}) {
  return (
    <section className="border-line bg-surface rounded-xl border p-5 md:p-6">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-ink text-[15px] font-bold tracking-tight">{title}</h2>
        {meta && (
          <span className="text-ink-subtle font-mono text-[10.5px] tracking-[0.1em] tabular-nums">
            {meta}
          </span>
        )}
      </div>
      {children}
    </section>
  )
}

/**
 * 프로필 설정(생성·수정 겸용) 폼 — 시안(handoff ProfileEditPage)의 섹션 구성을 따른다.
 *
 * 항상 "내" 프로필만 다룬다. 진입 시 현재 값(닉네임·한줄소개·이미지)을 불러와 채워둔다.
 *
 * 프로필 이미지는 파일을 골라둬도 즉시 업로드하지 않는다 — "저장"을 눌러 확정하는
 * 시점에만 업로드한다(게시물 작성 모달과 같은 패턴, Orphan File 방지).
 *
 * 기술 스택은 GET /api/users/{id}/interests로 기존 선택을 복원한다. 이 API가 생기기 전에는
 * 편집 화면이 늘 빈 상태로 시작했고, 그대로 저장하면 서버가 user_interests를 통째로
 * 갈아끼워 과거 선택이 사라졌다 — 닉네임만 고치려던 사용자가 태그를 잃는 문제였다.
 */
function ProfileSettingsForm() {
  const myUserId = useAuthStore((state) => state.userId)
  const { data: profile } = useUserProfile(myUserId ?? undefined)
  const { data: github } = useUserGithub(myUserId ?? undefined)
  const { data: tags } = useTags('TECH')
  const { data: interests } = useUserInterests(myUserId ?? undefined)
  const showToast = useToastStore((state) => state.show)

  const [nickname, setNickname] = useState('')
  const [introduce, setIntroduce] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
  const [tagDraft, setTagDraft] = useState('')
  const [tagError, setTagError] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [newImagePreviewUrl, setNewImagePreviewUrl] = useState<string | null>(null)
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null)
  const [nicknameError, setNicknameError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const navigate = useNavigate()
  const { mutate, isPending } = useCreateProfile()

  // 프로필이 로딩되면 현재 값으로 폼을 딱 한 번만 채운다. 매번 반영하면, 저장 중
  // 백그라운드 refetch가 편집 중이던 입력을 덮어써버릴 수 있다.
  const hasInitialized = useRef(false)
  useEffect(() => {
    if (hasInitialized.current || !profile) return
    hasInitialized.current = true
    setNickname(profile.nickname ?? '')
    setIntroduce(profile.introduce ?? '')
    setExistingImageUrl(profile.profile_image_url)
  }, [profile])

  /**
   * 관심 태그 복원 — 프로필과 **별개 쿼리**라 도착 시점이 달라 초기화도 따로 한다.
   * 빈 배열도 정상 응답이므로(태그를 하나도 안 고른 사용자) 값 자체가 있으면 완료로 본다.
   *
   * 이 플래그는 저장 시에도 쓴다: 복원에 실패한 상태로 빈 배열을 보내면 서버가
   * 기존 선택을 지워 버리기 때문이다(아래 handleSubmit 주석).
   */
  const hasInitializedTags = useRef(false)
  useEffect(() => {
    if (hasInitializedTags.current || !interests) return
    hasInitializedTags.current = true
    setSelectedTagIds(interests.map((tag) => tag.tag_id))
  }, [interests])

  // 미리보기용 blob URL은 다음 파일 선택 시·언마운트 시 반드시 해제한다.
  useEffect(() => {
    return () => {
      if (newImagePreviewUrl) URL.revokeObjectURL(newImagePreviewUrl)
    }
  }, [newImagePreviewUrl])

  const displayedImageUrl = newImagePreviewUrl ?? existingImageUrl
  const canSubmit =
    nickname.trim().length > 0 &&
    nickname.length <= MAX_NICKNAME_LENGTH &&
    introduce.length <= MAX_INTRODUCE_LENGTH

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    // 서버가 거절할 파일은 고르는 즉시 알려준다 — 저장 버튼을 누르고 업로드까지 간 뒤에
    // 실패하면 원인이 이미지였다는 걸 알기 어렵다.
    const invalidReason = file ? validateImageFile(file) : null
    if (invalidReason) {
      setErrorMessage(invalidReason)
      e.target.value = ''
      return
    }
    setErrorMessage('')
    setImageFile(file)
    setNewImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return file ? URL.createObjectURL(file) : null
    })
  }

  const tagList = tags ?? []
  /** 선택한 순서를 그대로 보여준다 — 마스터 순서로 정렬하면 방금 추가한 칩이 중간에 끼어든다. */
  const selectedTags = selectedTagIds
    .map((id) => tagList.find((t) => t.tag_id === id))
    .filter((t): t is NonNullable<typeof t> => t !== undefined)

  const draft = tagDraft.trim()
  /**
   * 입력 중 후보. 우리 백엔드는 **등록된 tag_id만** 받으므로(ProfileService가 없는 태그를
   * 거절한다) 아무 이름이나 새로 만들 수 없다. 그래서 시안의 자유 입력에 후보 목록을
   * 붙여, 뭘 칠 수 있는지 입력하면서 바로 보이게 했다 — 없는 이름은 추가 시점에 막힌다.
   */
  const tagSuggestions = draft
    ? tagList
        .filter(
          (t) =>
            !selectedTagIds.includes(t.tag_id) &&
            t.tag_name.toLowerCase().includes(draft.toLowerCase()),
        )
        .slice(0, MAX_TAG_SUGGESTIONS)
    : []

  function addTagById(tagId: number) {
    setSelectedTagIds((prev) => (prev.includes(tagId) ? prev : prev.concat(tagId)))
    setTagDraft('')
    setTagError('')
  }

  function removeTag(tagId: number) {
    setSelectedTagIds((prev) => prev.filter((id) => id !== tagId))
    setTagError('')
  }

  /** 입력창의 이름을 마스터에서 찾아 추가한다 (시안 addTag의 검증 문구를 그대로 따른다). */
  function addTagFromDraft() {
    if (!draft) return
    if (draft.length > MAX_TAG_LENGTH) {
      setTagError(`스택 이름은 ${MAX_TAG_LENGTH}자까지 쓸 수 있어요.`)
      return
    }
    const matched = tagList.find((t) => t.tag_name.toLowerCase() === draft.toLowerCase())
    if (!matched) {
      // 자유 입력으로 새 스택을 만들 수 없는 건 백엔드 제약이다(등록된 태그만 허용).
      // 사용자가 "왜 안 되지"로 끝나지 않게 이유와 다음 행동을 같이 알린다.
      setTagError('아직 등록되지 않은 스택이에요. 입력하면 뜨는 목록에서 골라주세요.')
      return
    }
    if (selectedTagIds.includes(matched.tag_id)) {
      setTagError('이미 추가한 스택이에요.')
      return
    }
    if (selectedTagIds.length >= MAX_TAGS) {
      setTagError(`스택은 ${MAX_TAGS}개까지 추가할 수 있어요.`)
      return
    }
    addTagById(matched.tag_id)
  }

  async function handleConnectGithub() {
    try {
      await redirectToGithubAuthorize()
    } catch (error) {
      showToast('error', getErrorMessage(error, 'GitHub 연동을 시작하지 못했습니다.'))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage('')
    setNicknameError('')

    let profileImageUrl: string | undefined
    if (imageFile) {
      setIsUploading(true)
      try {
        profileImageUrl = await uploadFile(imageFile)
      } catch (error) {
        setErrorMessage(getErrorMessage(error, '이미지 업로드에 실패했습니다.'))
        return
      } finally {
        setIsUploading(false)
      }
    }
    // 새로 고른 파일이 없으면 profile_image_url을 아예 안 보낸다 — 명세상 부분 갱신이라
    // 안 보낸 필드는 서버가 기존 값을 그대로 유지한다.
    //
    // 태그는 **복원이 끝났을 때만** 보낸다. 서버는 배열이 오면 기존 user_interests를
    // 통째로 갈아끼우므로, 아직 기존 선택을 못 받아온 상태에서 빈 배열을 보내면 사용자가
    // 고른 태그가 전부 지워진다. 복원이 끝났다면 빈 배열도 그대로 보낸다 — 그래야 태그를
    // 모두 빼는 것도 저장된다.
    //
    // introduce는 반대로 **비어 있어도 반드시 보낸다.** 서버가 "안 보낸 필드는 유지"라서
    // 비었을 때 undefined로 빼면 한 번 적은 소개를 영영 지울 수 없다(빈 문자열은 보내지면
    // 그대로 저장돼 화면에서 사라진다).
    mutate(
      {
        nickname: nickname.trim(),
        introduce: introduce.trim(),
        profile_image_url: profileImageUrl,
        interest_tag_ids: hasInitializedTags.current ? selectedTagIds : undefined,
      },
      {
        // 최초 생성이든 수정이든 저장하면 바로 내 프로필로 간다.
        // 예전엔 최초 생성일 때만 GitHub 연동 페이지(/settings/github)를 한 단계 더 끼웠는데,
        // 가입 직후에 강제로 거치게 할 만큼 중요한 단계가 아니라 뺐다 — 연동은 선택이고,
        // 미연동이면 프로필의 잔디 자리에 안내와 연동 버튼이 그대로 뜬다(GithubSummary).
        onSuccess: () => navigate('/users/me', { replace: true }),
        onError: (error) => {
          // 닉네임 중복은 저장 시도 시점에만 알 수 있다 (사전 확인 API 없음).
          const isDuplicateNickname =
            axios.isAxiosError<ApiErrorResponse>(error) &&
            error.response?.data.code === 'USER_DUPLICATE_NICKNAME'
          if (isDuplicateNickname) setNicknameError('이미 사용 중인 닉네임입니다.')
          else setErrorMessage(getErrorMessage(error, '프로필 저장에 실패했습니다.'))
        },
      },
    )
  }

  const isSubmitting = isUploading || isPending

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">
        <Section title="아바타">
          <div className="flex flex-wrap items-center gap-5">
            {displayedImageUrl ? (
              <img
                src={displayedImageUrl}
                alt="프로필 이미지 미리보기"
                className="border-line h-20 w-20 rounded-full border object-cover"
              />
            ) : (
              <div className="border-line bg-surface-muted text-ink-subtle flex h-20 w-20 items-center justify-center rounded-full border text-2xl font-semibold">
                {nickname.trim().charAt(0) || '?'}
              </div>
            )}
            <div className="flex flex-col gap-2.5">
              <label
                htmlFor="profileImage"
                className="border-line hover:bg-surface-muted inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border px-4 text-[13.5px] transition-colors"
              >
                이미지 올리기
              </label>
              <input
                id="profileImage"
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={handleImageChange}
                className="hidden"
              />
              <p className="text-ink-subtle text-[12.5px] leading-relaxed break-keep">
                정사각형 이미지를 권장해요. 없으면 닉네임 첫 글자로 표시됩니다.
              </p>
            </div>
          </div>
        </Section>

        <Section title="기본 정보">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nickname" className="text-ink-muted text-[12.5px] tracking-wide">
                닉네임
              </label>
              <input
                id="nickname"
                required
                maxLength={MAX_NICKNAME_LENGTH}
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value)
                  setNicknameError('')
                }}
                placeholder="다른 개발자에게 보일 이름"
                className="border-line focus:border-brand min-h-11 rounded-lg border px-3 text-sm transition-colors outline-none"
              />
              {nicknameError && <p className="text-danger text-[12.5px]">{nicknameError}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="introduce" className="text-ink-muted text-[12.5px] tracking-wide">
                한 줄 소개
              </label>
              <textarea
                id="introduce"
                rows={3}
                maxLength={MAX_INTRODUCE_LENGTH}
                value={introduce}
                onChange={(e) => setIntroduce(e.target.value)}
                placeholder="무엇을 만드는 사람인지 적어보세요"
                className="border-line focus:border-brand resize-y rounded-lg border p-3 text-sm leading-relaxed transition-colors outline-none"
              />
              <p className="text-ink-subtle text-right font-mono text-[11.5px] tabular-nums">
                {introduce.length} / {MAX_INTRODUCE_LENGTH}
              </p>
            </div>
          </div>
        </Section>

        <Section title="기술 스택" meta={`${selectedTagIds.length} / ${MAX_TAGS}`}>
          {/* 추가한 스택 — 시안대로 칩에 제거(×) 버튼이 붙는다. */}
          <div className="mb-3.5 flex flex-wrap gap-2">
            {selectedTags.map((tag) => (
              <span
                key={tag.tag_id}
                className="border-line bg-surface-muted text-ink font-mono hw-chipin inline-flex items-center gap-[7px] rounded-full border py-1.5 pr-2.5 pl-3 text-[12px]"
              >
                {tag.tag_name}
                <button
                  type="button"
                  aria-label={`${tag.tag_name} 제거`}
                  onClick={() => removeTag(tag.tag_id)}
                  className="text-ink/60 hover:text-ink -mr-1 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full transition-colors"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </span>
            ))}
            {selectedTags.length === 0 && (
              <span className="text-ink-subtle text-[13px]">아직 추가한 스택이 없어요.</span>
            )}
          </div>

          {/* 입력 + 추가. 이 폼 안에 또 form을 둘 수 없어(중첩 form은 무효) Enter를 직접 받는다. */}
          <div className="flex items-start gap-2">
            <div className="relative min-w-0 flex-1">
              <input
                type="text"
                value={tagDraft}
                onChange={(e) => {
                  setTagDraft(e.target.value)
                  setTagError('')
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return
                  // 바깥 폼이 submit되어 프로필이 저장돼 버리는 걸 막는다.
                  e.preventDefault()
                  addTagFromDraft()
                }}
                disabled={selectedTagIds.length >= MAX_TAGS}
                placeholder="스택 이름을 입력하고 Enter"
                aria-label="기술 스택 입력"
                className="border-line focus:border-brand font-mono min-h-[42px] w-full rounded-lg border px-3 text-[13.5px] transition-colors outline-none disabled:opacity-50"
              />
              {/* 등록된 스택만 저장할 수 있어서, 입력 중 고를 수 있는 것을 바로 보여준다. */}
              {tagSuggestions.length > 0 && (
                <ul className="border-line bg-surface absolute inset-x-0 top-[46px] z-20 flex list-none flex-col overflow-hidden rounded-lg border p-0 shadow-lg">
                  {tagSuggestions.map((tag) => (
                    <li key={tag.tag_id}>
                      <button
                        type="button"
                        onClick={() => addTagById(tag.tag_id)}
                        className="hover:bg-surface-muted text-ink font-mono block w-full px-3 py-2 text-left text-[13px] transition-colors"
                      >
                        {tag.tag_name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {tagError && (
                <p role="alert" className="text-danger mt-1.5 text-[12.5px] break-keep">
                  {tagError}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={addTagFromDraft}
              disabled={!draft || selectedTagIds.length >= MAX_TAGS}
              className="border-line hover:bg-surface-muted min-h-[42px] flex-none rounded-lg border px-[18px] text-[13.5px] transition-colors disabled:opacity-50"
            >
              추가
            </button>
          </div>
        </Section>

        <Section title="GitHub 연동">
          <div className="border-line bg-surface-muted flex flex-wrap items-center gap-4 rounded-lg border p-4">
            <div className="min-w-0 flex-1">
              {github ? (
                <>
                  <p className="text-ink truncate font-mono text-[13px]">
                    github.com/{github.github_login}
                  </p>
                  <p className="text-ink-muted mt-1 text-[12px]">
                    연동됨 · 성장 초원에 커밋이 표시돼요
                  </p>
                </>
              ) : (
                <>
                  <p className="text-ink text-[13.5px]">연동되지 않음</p>
                  <p className="text-ink-muted mt-1 text-[12px]">
                    연동하면 프로필에 성장 초원이 생겨요.
                  </p>
                </>
              )}
            </div>
            {!github && <GithubConnectButton onClick={handleConnectGithub} />}
          </div>
        </Section>

        {errorMessage && <p className="text-danger text-sm">{errorMessage}</p>}
      </div>

      {/* 시안의 하단 고정 저장 바. 섹션이 길어 스크롤해도 저장 버튼이 늘 닿는 곳에 있다.
          이 화면이 셸(AppLayout) 안으로 들어오면서 셸을 피해 자리를 잡아야 한다:
            데스크톱 — 콘텐츠와 같은 200px 오프셋에서 시작(안 그러면 좌측 레일 위로 깔린다)
            모바일   — 하단 탭바 바로 위. 탭바 높이는 항목 min-h 58px + 상단 border 1px
                       = 59px다(58로 잡으면 1px 겹친다). safe-area는 탭바가 이미
                       먹으므로 여기서는 데스크톱에서만 그 여백을 더한다. */}
      <div className="border-line bg-surface/95 fixed inset-x-0 bottom-[calc(59px+env(safe-area-inset-bottom))] z-40 border-t backdrop-blur-[10px] md:bottom-0 md:left-[200px] md:pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-full max-w-[720px] items-center gap-2.5 px-4 py-3 md:px-6">
          <span className="text-ink-subtle flex-1 text-[12.5px]">
            {isUploading ? '이미지를 올리는 중이에요.' : isPending ? '저장하는 중이에요.' : ''}
          </span>
          <Link
            to="/users/me"
            className="border-line hover:bg-surface-muted inline-flex min-h-10 items-center rounded-lg border px-4 text-[13.5px] transition-colors"
          >
            취소
          </Link>
          <button
            type="submit"
            disabled={!canSubmit || isSubmitting}
            className="bg-brand hover:bg-brand-hover min-h-10 rounded-lg px-5 text-sm font-semibold text-white transition-colors disabled:opacity-50"
          >
            저장
          </button>
        </div>
      </div>
    </form>
  )
}

export default ProfileSettingsForm
