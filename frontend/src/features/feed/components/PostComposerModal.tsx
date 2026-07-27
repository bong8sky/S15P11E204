import { useEffect, useState } from 'react'

/**
 * 게시물 작성 모달.
 *
 * URL을 주지 않는다 — 뒤로가기로 작성 중인 내용이 날아가는 게 더 나쁘기 때문.
 * 그래서 라우트가 아니라 AppLayout의 로컬 상태로 연다.
 *
 * 명세: 페이지 이동 없이 팝업 / 미디어를 먼저 입력한 뒤 본문 /
 *       이미지·내용·기술 스택 태그 폼 / 프로젝트 선택 시 배포 URL 필드 추가
 * 수정도 이 모달을 재사용한다 (기존 값이 채워진 상태로 열림).
 */

type PostType = 'PROJECT' | 'CARD_NEWS'

const FIELDS: Record<PostType, string[]> = {
  PROJECT: [
    '썸네일 이미지',
    '본문 (Markdown)',
    '기술 스택 태그',
    'GitHub URL',
    '배포 URL — iframe 라이브 데모용',
  ],
  CARD_NEWS: ['이미지 여러 장 (순서 지정)', '본문', '기술 스택 태그'],
}

export default function PostComposerModal({ onClose }: { onClose: () => void }) {
  const [postType, setPostType] = useState<PostType>('PROJECT')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface w-full max-w-lg rounded-xl p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-baseline justify-between">
          <h2 className="text-ink text-lg font-bold tracking-tight">게시물 작성</h2>
          <span className="text-ink-subtle font-mono text-xs">URL 없음 · 모달</span>
        </div>

        <div className="border-line mt-4 flex gap-1 rounded-lg border p-1">
          {(['PROJECT', 'CARD_NEWS'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setPostType(type)}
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

        <p className="text-ink-subtle mt-5 text-xs font-semibold tracking-wide uppercase">
          입력 필드
        </p>
        <ul className="mt-2 flex flex-col gap-1">
          {FIELDS[postType].map((field) => (
            <li key={field} className="text-ink-muted text-sm">
              · {field}
            </li>
          ))}
        </ul>

        <div className="border-line mt-5 border-t pt-4">
          <p className="text-ink-subtle text-xs font-semibold tracking-wide uppercase">
            호출할 API
          </p>
          <p className="text-ink-muted mt-1 font-mono text-sm">POST /api/posts</p>
          <p className="text-ink-muted font-mono text-sm">
            PATCH /api/posts/{'{post_id}'} (수정 시 재사용)
          </p>
        </div>

        <p className="text-ink-muted mt-4 text-sm">
          AI 요약은 이 화면이 아니라 게시글 상세에서 동작한다 (2026-07-27 확정). 작성 시
          기술 스택은 사용자가 직접 태그로 고른다.
        </p>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="text-ink-muted hover:text-ink rounded-lg px-4 py-2 text-sm"
          >
            취소
          </button>
          <button
            type="button"
            disabled
            className="bg-brand rounded-lg px-4 py-2 text-sm font-semibold text-white opacity-40"
          >
            게시
          </button>
        </div>
      </div>
    </div>
  )
}
