import { useEffect, useState } from 'react'

/** 이 시간 안에 load 이벤트가 없으면 실패로 간주한다 — 무한 스켈레톤 방지. */
const LOAD_TIMEOUT_MS = 12_000

/**
 * 게시글 상세 좌측 체험 영역 — 배포된 프로젝트(deploy_url)를 iframe으로 띄운다.
 *
 * deploy_url은 깃허브 주소가 아니라 아무 배포 사이트나 된다 (posts.project_link).
 *
 * sandbox에 allow-same-origin을 **반드시 포함**해야 한다. 빼면 iframe이 주인 없는
 * 오리진(opaque origin)이 되어 안의 페이지가 localStorage/쿠키에 손대는 순간
 * SecurityError로 죽는다 — 요즘 SPA 대부분이 시작할 때 localStorage를 읽어서,
 * 실제로 hextris.io가 초기화 단계에서 즉사해 "정적 화면만 뜨고 게임이 안 나오는"
 * 버그가 있었다. deploy_url은 항상 외부 오리진이라 allow-same-origin을 줘도
 * 그 페이지는 자기 오리진으로 돌아갈 뿐, 우리 앱과는 동일 출처 정책으로 격리된다.
 *
 * 한계: 배포 사이트가 X-Frame-Options로 삽입을 거부해도 브라우저는 load 이벤트를
 * 정상적으로 쏘고 교차 출처라 내용 확인도 불가능하다 — 즉 "차단됐음"을 코드로 알 수 없다.
 * 그래서 실패 화면은 타임아웃(load 자체가 안 오는 경우)만 잡고, 차단으로 흰 화면이
 * 보이는 경우는 상단바의 '새 창에서 열기'가 우회로다.
 */
export default function DemoStage({ url, title }: { url: string; title: string }) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  // key를 바꿔 iframe을 다시 만든다 — src만 다시 넣으면 브라우저가 재시도하지 않을 수 있다.
  const [frameKey, setFrameKey] = useState(0)

  useEffect(() => {
    if (status !== 'loading') return
    const timer = setTimeout(() => setStatus('error'), LOAD_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [status, frameKey])

  const retry = () => {
    setStatus('loading')
    setFrameKey((key) => key + 1)
  }

  return (
    <div className="absolute inset-0">
      {status !== 'error' && (
        <iframe
          key={frameKey}
          src={url}
          title={`${title} 라이브 데모`}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
          onLoad={() => setStatus('ok')}
          className="h-full w-full border-0 bg-white"
        />
      )}

      {status === 'loading' && (
        <div className="bg-surface-muted absolute inset-0 flex flex-col gap-3 p-5">
          <div className="bg-surface min-h-12 flex-1 animate-pulse rounded-lg" />
          <div className="flex min-h-0 flex-[2] gap-3">
            <div className="bg-surface flex-1 animate-pulse rounded-lg" />
            <div className="bg-surface flex-1 animate-pulse rounded-lg" />
          </div>
          <p className="text-ink-subtle py-1 text-center text-sm">
            배포된 프로젝트를 불러오는 중...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="bg-surface-muted absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-ink font-semibold">미리보기를 불러오지 못했어요</p>
          <p className="text-ink-muted max-w-sm text-sm leading-relaxed break-keep">
            배포 사이트가 응답하지 않았어요. 새 창에서 열면 정상적으로 확인할 수
            있어요.
          </p>
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              onClick={retry}
              className="border-line hover:bg-surface rounded-lg border px-4 py-2 text-sm"
            >
              다시 시도
            </button>
            <button
              type="button"
              onClick={() => window.open(url, '_blank', 'noopener')}
              className="bg-brand rounded-lg px-4 py-2 text-sm font-semibold text-white"
            >
              새 창에서 열기
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
