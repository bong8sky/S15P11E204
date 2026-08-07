import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { IMAGE_ACCEPT, uploadFile, validateImageFile } from '@/api/files'
import { useCreateProfile, useTags, useUserGithub, useUserProfile } from '../hooks'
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
 * ⚠️ 기술 스택의 한계: 저장(interest_tag_ids)은 되지만 ProfileResponse에 태그 필드가 없어
 * 편집 화면이 기존 선택을 복원하지 못한다. 그래서 재진입하면 비어 보이고, 그 상태로
 * 저장하면 과거 선택이 덮어써진다. 사용자가 모르고 날리지 않도록 화면에 그 사실을 적어 뒀다.
 * 백엔드에 조회 응답 확장을 요청해 둔 상태다(docs/api-request-profile-tags.md).
 */
function ProfileSettingsForm() {
  const myUserId = useAuthStore((state) => state.userId)
  const { data: profile } = useUserProfile(myUserId ?? undefined)
  const { data: github } = useUserGithub(myUserId ?? undefined)
  const { data: tags } = useTags('TECH')
  const showToast = useToastStore((state) => state.show)

  const [nickname, setNickname] = useState('')
  const [introduce, setIntroduce] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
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

  function toggleTag(tagId: number) {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : prev.length >= MAX_TAGS
          ? prev
          : prev.concat(tagId),
    )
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
    // 안 보낸 필드는 서버가 기존 값을 그대로 유지한다. 태그도 같은 이유로, 이번에 하나도
    // 안 골랐으면 보내지 않는다(빈 배열을 보내면 기존 선택이 지워진다).
    //
    // introduce는 반대로 **비어 있어도 반드시 보낸다.** 서버가 "안 보낸 필드는 유지"라서
    // 비었을 때 undefined로 빼면 한 번 적은 소개를 영영 지울 수 없다(빈 문자열은 보내지면
    // 그대로 저장돼 화면에서 사라진다).
    mutate(
      {
        nickname: nickname.trim(),
        introduce: introduce.trim(),
        profile_image_url: profileImageUrl,
        interest_tag_ids: selectedTagIds.length > 0 ? selectedTagIds : undefined,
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
          {/* 저장은 되지만 되읽을 수 없다는 걸 사용자에게 알린다 — 모르고 저장하면
              과거 선택이 덮어써지기 때문이다. 조회 API가 보강되면 이 문구를 지운다. */}
          <p className="text-ink-subtle mb-3 text-[12.5px] leading-relaxed break-keep">
            선택한 스택은 저장되지만, 아직 이 화면에서 이전 선택을 다시 불러오지 못해요.
            건드리지 않으면 기존 선택은 그대로 유지됩니다.
          </p>
          {tags && tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const selected = selectedTagIds.includes(tag.tag_id)
                return (
                  <button
                    key={tag.tag_id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTag(tag.tag_id)}
                    className={`font-mono inline-flex items-center rounded-full border px-3 py-[5px] text-[12px] tracking-[0.02em] transition-colors ${
                      selected
                        ? 'border-brand bg-brand-subtle text-brand-deep'
                        : 'border-line bg-surface text-ink-muted hover:border-ink-subtle'
                    }`}
                  >
                    {tag.tag_name}
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="text-ink-subtle text-[13px]">불러올 수 있는 스택이 없어요.</p>
          )}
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
