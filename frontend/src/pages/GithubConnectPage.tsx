import { useNavigate } from 'react-router-dom'
import { getErrorMessage } from '@/api/errors'
import { useAuthStore } from '@/stores/useAuthStore'
import { useToastStore } from '@/stores/useToastStore'
import { useUserGithub } from '@/features/profile/hooks'
import { redirectToGithubAuthorize } from '@/features/profile/github-oauth'
import GithubConnectButton from '@/features/profile/components/GithubConnectButton'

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
 *
 * 레이아웃: 온보딩 단계(프로필 설정 → 여기)라 사이드바 없이 단독으로 뜨므로 뷰포트
 * 가운데에 세로·가로 정렬한다. 형제 화면인 ProfileSettingsPage는 폼이 길어 상단 정렬을
 * 유지하고 있어서 지금은 두 단계의 정렬이 다르다.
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
    // 셸(사이드바) 없이 뜨는 단독 화면이라 뷰포트 전체를 써서 가운데 정렬한다.
    // dvh를 쓰는 이유: 모바일 브라우저는 주소창 높이가 변하는데 vh는 그걸 반영하지 않아
    // 스크롤이 생기거나 컨텐츠가 아래로 밀린다.
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 p-8 text-center">
      <h1 className="text-ink text-2xl font-bold tracking-tight">GitHub 연동</h1>

      {/* 연동 여부와 무관하게 항상 보여준다 — 상태에 따라 나타났다 사라지면 가운데 정렬이
          통째로 흔들린다. 문구도 두 상태 모두에서 말이 되게 썼다. */}
      <div className="flex w-full flex-col gap-3">
        <p className="text-ink-muted text-sm">커밋 활동을 가져와 프로필을 채웁니다.</p>
        <ul className="text-ink-muted flex flex-col gap-2 text-left text-[13.5px] leading-relaxed">
          {[
            ['성장 초원', '최근 1년 커밋을 잔디와 초원으로'],
            ['기술 스택', '주로 쓰는 언어 비율'],
            ['업적 배지', '활동 일수에 따른 등급'],
          ].map(([name, desc]) => (
            <li key={name} className="flex gap-2">
              <span aria-hidden className="text-ink-subtle">
                ·
              </span>
              <span>
                <span className="text-ink font-medium">{name}</span> — {desc}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* 로딩·연동됨·미연동 세 상태의 높이를 가장 큰 것(버튼 + 권한 안내)에 맞춰 둔다.
          이게 없으면 조회가 끝나는 순간 가운데 정렬된 화면 전체가 위아래로 흔들린다. */}
      <div className="flex min-h-[104px] flex-col items-center justify-center gap-3">
        {isPending && <p className="text-ink-muted text-sm">확인 중...</p>}

        {!isPending && github && (
          <p className="text-ink text-sm">
            <span className="font-semibold">@{github.github_login}</span> 계정과 연동되어
            있습니다.
          </p>
        )}

        {!isPending && !github && (
          <>
            <GithubConnectButton onClick={handleConnect} label="GitHub 연동하기" />
            {/* GitHub OAuth App에는 비공개 저장소 읽기 전용 scope가 없어서(읽기/쓰기가 한
                덩어리) repo 권한을 요청하게 된다. 승인 화면에서 놀라지 않도록 미리 알린다. */}
            <p className="text-ink-subtle text-xs leading-relaxed">
              비공개 저장소 커밋까지 세기 위해 저장소 접근 권한을 요청합니다.
            </p>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate('/users/me', { replace: true })}
        className="text-ink-subtle text-sm hover:underline"
      >
        {github ? '계속하기 →' : '건너뛰기'}
      </button>
    </div>
  )
}
