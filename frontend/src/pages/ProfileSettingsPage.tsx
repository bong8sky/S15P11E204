import { Link } from 'react-router-dom'
import ProfileSettingsForm from '@/features/profile/components/ProfileSettingsForm'

/**
 * 프로필 설정(생성·수정 겸용). 최초 로그인(회원가입 후 로그인, 소셜 신규가입) 온보딩과
 * ProfilePage의 "프로필 편집" 둘 다 이 화면을 쓴다. 저장하면 어느 쪽이든 내 프로필로 간다.
 *
 * 사이드바(AppLayout) 안에서 뜬다 — 온보딩 중에도 다른 화면으로 빠져나갈 길이 있어야 해서다.
 * 저장 바가 화면 하단에 고정되므로 셸의 레일·탭바를 피하는 처리는 ProfileSettingsForm에 있다.
 *
 * 레이아웃은 시안(handoff ProfileEditPage)을 따른다: 폭 720px, 상단에 "프로필로"
 * 돌아가기 링크, 제목 + 설명, 그 아래 카드형 섹션들. 저장 버튼은 폼이 하단 고정 바로 그린다.
 *
 * 시안의 6개 섹션 중 4개만 구현했다 — "공개 설정" 토글과 "계정 삭제"는 백엔드에
 * 대응하는 필드·엔드포인트가 없다(users에 visibility 컬럼 없음, DELETE /api/users/me 없음).
 * 눌러도 아무 일이 없는 UI를 두지 않으려고 뺐다.
 */
export default function ProfileSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-6 pb-32 md:px-6 md:py-8 md:pb-36">
      <Link
        to="/users/me"
        className="border-line text-ink-muted hover:bg-surface-muted mb-5 inline-flex min-h-9 items-center gap-2 rounded-full border pr-3 pl-2.5 text-[13px] transition-colors"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        프로필로
      </Link>

      <h1 className="text-ink text-2xl font-bold tracking-tight">프로필 설정</h1>
      <p className="text-ink-muted mt-1.5 mb-6 text-sm leading-relaxed break-keep">
        여기서 바꾼 내용은 다른 개발자에게 보이는 프로필에 그대로 반영돼요.
      </p>

      <ProfileSettingsForm />
    </div>
  )
}
