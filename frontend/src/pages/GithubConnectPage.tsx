import { useNavigate } from 'react-router-dom'
import { getErrorMessage } from '@/api/errors'
import { useAuthStore } from '@/stores/useAuthStore'
import { useToastStore } from '@/stores/useToastStore'
import { useUserGithub } from '@/features/profile/hooks'
import { redirectToGithubAuthorize } from '@/features/profile/github-oauth'

/**
 * GitHub 연동 설정 페이지 — "연동하기" 버튼만 있다.
 *
 * 2026-08-05 백엔드 설계 변경: GitHub의 콜백은 이제 이 페이지가 아니라 백엔드 콜백
 * 엔드포인트로 바로 간다. "연동하기"를 누르면 브라우저가 이 페이지를 완전히 떠나고,
 * 백엔드가 처리를 끝내면 여기로 돌아오지 않고 곧장 프로필(/users/me)이나
 * (INVALID_STATE일 땐) 홈(/)으로 리다이렉트한다 — 결과 토스트는 그쪽에서
 * useGithubConnectResult가 보여준다. 그래서 이 페이지엔 code/state 콜백 처리
 * 로직이 전혀 없다.
 *
 * GitHub 연동은 선택 사항이라 "건너뛰기"를 항상 보여준다.
 */
export default function GithubConnectPage() {
  const myUserId = useAuthStore((s) => s.userId)
  const navigate = useNavigate()
  const { data: github, isPending } = useUserGithub(myUserId ?? undefined)
  const show = useToastStore((s) => s.show)

  async function handleConnect() {
    try {
      await redirectToGithubAuthorize()
    } catch (error) {
      show('error', getErrorMessage(error, 'GitHub 연동을 시작하지 못했습니다.'))
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-8">
      <p className="text-ink-subtle font-mono text-xs tracking-wider uppercase">
        /settings/github
      </p>
      <h1 className="text-ink mt-2 text-2xl font-bold tracking-tight">GitHub 연동</h1>

      {isPending && <p className="text-ink-muted mt-4 text-sm">확인 중...</p>}

      {!isPending && github && (
        <p className="text-ink mt-4 text-sm">
          <span className="font-semibold">@{github.github_login}</span> 계정과 연동되어
          있습니다.
        </p>
      )}

      {!isPending && !github && (
        <button
          type="button"
          onClick={handleConnect}
          className="bg-brand hover:bg-brand-hover mt-4 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors"
        >
          GitHub 연동하기
        </button>
      )}

      <button
        type="button"
        onClick={() => navigate('/users/me', { replace: true })}
        className="text-ink-subtle mt-4 block text-sm hover:underline"
      >
        {github ? '계속하기 →' : '건너뛰기'}
      </button>
    </div>
  )
}
