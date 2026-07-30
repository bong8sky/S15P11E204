import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useCreateProfile } from '../hooks'
import { getErrorMessage } from '@/api/errors'
import type { ApiErrorResponse } from '@/api/types'

/** 백엔드 ProfileCreateRequest의 @Size 제약과 같은 값. 한쪽만 바꾸면 조용히 어긋난다. */
const MAX_NICKNAME_LENGTH = 30
const MAX_INTRODUCE_LENGTH = 255

/**
 * 프로필 설정(생성) 폼.
 *
 * POST /api/profiles는 명세상 모든 필드가 선택(빈 JSON도 허용)이지만,
 * 이 화면은 회원가입 직후 온보딩이라 닉네임만 프론트에서 필수로 강제한다.
 * 프로필 이미지·관심 태그는 업로드 API·태그 조회 API가 아직 없어 이번 라운드는 제외.
 */
function ProfileSettingsForm() {
  const [nickname, setNickname] = useState('')
  const [introduce, setIntroduce] = useState('')
  const [nicknameError, setNicknameError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()
  const { mutate, isPending } = useCreateProfile()

  const canSubmit =
    nickname.trim().length > 0 &&
    nickname.length <= MAX_NICKNAME_LENGTH &&
    introduce.length <= MAX_INTRODUCE_LENGTH

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage('')
    setNicknameError('')
    mutate(
      { nickname: nickname.trim(), introduce: introduce.trim() || undefined },
      {
        // 온보딩(최초 생성)·수정 둘 다 이 폼을 쓴다. 저장 후 내 프로필로 보내면
        // 방금 바뀐 내용을 바로 확인할 수 있다.
        onSuccess: () => navigate('/users/me', { replace: true }),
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
        disabled={!canSubmit || isPending}
        className="bg-brand hover:bg-brand-hover rounded-lg px-3 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50"
      >
        {isPending ? '저장 중...' : '완료'}
      </button>
    </form>
  )
}

export default ProfileSettingsForm
