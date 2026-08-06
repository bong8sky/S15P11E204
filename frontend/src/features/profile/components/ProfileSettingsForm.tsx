import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { IMAGE_ACCEPT, uploadFile, validateImageFile } from '@/api/files'
import { useCreateProfile, useUserProfile } from '../hooks'
import { useAuthStore } from '@/stores/useAuthStore'
import { getErrorMessage } from '@/api/errors'
import type { ApiErrorResponse } from '@/api/types'

/** 백엔드 ProfileCreateRequest의 @Size 제약과 같은 값. 한쪽만 바꾸면 조용히 어긋난다. */
const MAX_NICKNAME_LENGTH = 30
const MAX_INTRODUCE_LENGTH = 255

/**
 * 프로필 설정(생성·수정 겸용) 폼.
 *
 * 항상 "내" 프로필만 다룬다 — 회원가입 직후 온보딩과 ProfilePage의 "프로필 수정"
 * 버튼 둘 다 이 화면을 쓴다. 진입 시 현재 값(닉네임·한줄소개·이미지)을 불러와 채워둔다.
 *
 * POST /api/profiles는 명세상 모든 필드가 선택(빈 JSON도 허용)이지만,
 * 프론트에서는 닉네임만 필수로 강제한다. 관심 태그는 태그 조회 API가 아직 없어 제외.
 *
 * 프로필 이미지는 파일을 골라둬도 즉시 업로드하지 않는다 — "완료" 눌러 저장을
 * 확정하는 시점에만 업로드한다(게시물 작성 모달과 같은 패턴, Orphan File 방지).
 */
function ProfileSettingsForm() {
  const myUserId = useAuthStore((state) => state.userId)
  const { data: profile } = useUserProfile(myUserId ?? undefined)

  const [nickname, setNickname] = useState('')
  const [introduce, setIntroduce] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [newImagePreviewUrl, setNewImagePreviewUrl] = useState<string | null>(null)
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null)
  const [nicknameError, setNicknameError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const navigate = useNavigate()
  const { mutate, isPending } = useCreateProfile()

  // 폼이 처음 뜬 시점에 닉네임이 비어있었는지로 "온보딩(최초 생성)"과 "수정"을 구분한다.
  // 온보딩(회원가입 직후·최초 소셜 로그인)이면 저장 후 GitHub 연동 페이지로(건너뛰기 가능,
  // GithubConnectPage 참고), 수정(프로필 페이지의 "프로필 수정" 버튼)이면 원래 보던
  // 내 프로필로 돌아간다.
  const isOnboarding = useRef(false)

  // 프로필이 로딩되면 현재 값으로 폼을 딱 한 번만 채운다. 매번 반영하면, 저장 중
  // 백그라운드 refetch가 편집 중이던 입력을 덮어써버릴 수 있다.
  const hasInitialized = useRef(false)
  useEffect(() => {
    if (hasInitialized.current || !profile) return
    hasInitialized.current = true
    isOnboarding.current = !profile.nickname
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

  // 새로 고른 파일이 있으면 그 미리보기를, 없으면 기존에 저장돼 있던 이미지를 보여준다.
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
      e.target.value = '' // 같은 파일을 고쳐서 다시 고를 수 있게 비운다
      return
    }
    setErrorMessage('')
    setImageFile(file)
    setNewImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return file ? URL.createObjectURL(file) : null
    })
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
    // 새로 고른 파일이 없으면 profile_image_url을 아예 안 보낸다 — 명세상
    // 부분 갱신이라, 안 보낸 필드는 서버가 기존 값을 그대로 유지한다.

    mutate(
      {
        nickname: nickname.trim(),
        introduce: introduce.trim() || undefined,
        profile_image_url: profileImageUrl,
      },
      {
        // 온보딩이면 GitHub 연동 페이지로, 수정이면 내 프로필로 돌아간다 (isOnboarding 선언부 참고).
        // fromOnboarding 플래그로 GithubConnectPage가 "건너뛰기" 버튼을 보일지 판단한다 —
        // 프로필 페이지의 "GitHub 연동" 버튼으로 들어왔을 땐 건너뛸 온보딩 자체가 없어서 안 보여준다.
        onSuccess: () =>
          navigate(isOnboarding.current ? '/settings/github' : '/users/me', {
            replace: true,
            state: isOnboarding.current ? { fromOnboarding: true } : undefined,
          }),
        onError: (error) => {
          // 닉네임 중복은 저장 시도 시점에만 알 수 있다 (사전 확인 API 없음).
          const isDuplicateNickname =
            axios.isAxiosError<ApiErrorResponse>(error) &&
            error.response?.data.code === 'USER_DUPLICATE_NICKNAME'

          if (isDuplicateNickname) {
            setNicknameError('이미 사용 중인 닉네임입니다.')
          } else {
            setErrorMessage(
              getErrorMessage(error, '프로필 저장에 실패했습니다.'),
            )
          }
        },
      },
    )
  }

  const isSubmitting = isUploading || isPending

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-2">
        {displayedImageUrl ? (
          <img
            src={displayedImageUrl}
            alt="프로필 이미지 미리보기"
            className="border-line h-20 w-20 rounded-full border object-cover"
          />
        ) : (
          <div className="border-line bg-surface text-ink-subtle flex h-20 w-20 items-center justify-center rounded-full border text-xs">
            사진 없음
          </div>
        )}
        <label
          htmlFor="profileImage"
          className="border-line hover:bg-surface-muted cursor-pointer rounded-lg border px-3 py-1.5 text-xs"
        >
          이미지 선택
        </label>
        <input
          id="profileImage"
          type="file"
          accept={IMAGE_ACCEPT}
          onChange={handleImageChange}
          className="hidden"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="nickname" className="text-ink-muted text-sm font-medium">
          닉네임:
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
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
        {nicknameError && (
          <p className="text-danger text-sm">{nicknameError}</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="introduce"
          className="text-ink-muted text-sm font-medium"
        >
          한줄소개:
        </label>
        <textarea
          id="introduce"
          rows={3}
          maxLength={MAX_INTRODUCE_LENGTH}
          value={introduce}
          onChange={(e) => setIntroduce(e.target.value)}
          className="border-line rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      {errorMessage && <p className="text-danger text-sm">{errorMessage}</p>}

      <button
        type="submit"
        disabled={!canSubmit || isSubmitting}
        className="bg-brand hover:bg-brand-hover rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
      >
        {isUploading ? '이미지 업로드 중...' : isPending ? '저장 중...' : '완료'}
      </button>
    </form>
  )
}

export default ProfileSettingsForm
