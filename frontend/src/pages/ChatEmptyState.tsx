/** /chat 인덱스 라우트 — 방을 아직 고르지 않았을 때 우측 패널에 뜨는 안내. */
export default function ChatEmptyState() {
  return (
    <div className="flex h-full items-center justify-center">
      <p className="text-ink-muted text-sm">대화방을 선택해주세요.</p>
    </div>
  )
}
