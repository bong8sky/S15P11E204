/**
 * 인증 화면 좌측 브랜드 패널 (시안 Login.dc.html 좌측 컬럼).
 * 로고 + 헤드라인 + 프로젝트 큐브 일러스트 + 통계 3종.
 * 색은 전부 index.css의 토큰(var(--color-*))을 쓴다 — 리터럴 색 금지.
 */

function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
      <circle cx="12" cy="12" r="1.7" fill="var(--color-brand)" stroke="none" />
    </svg>
  )
}

function StatCell({
  label,
  value,
  icon,
  first = false,
}: {
  label: string
  value: string
  icon: React.ReactNode
  first?: boolean
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 ${first ? '' : 'border-line border-l pl-3.5'}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--color-brand)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        className="hidden flex-none lg:block"
      >
        {icon}
      </svg>
      <div>
        <div className="text-ink text-lg leading-tight font-bold whitespace-nowrap tabular-nums">
          {value}
        </div>
        <div className="text-ink-subtle mt-0.5 text-[11.5px] whitespace-nowrap">{label}</div>
      </div>
    </div>
  )
}

function BrandPanel() {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="text-ink">
          <BrandMark size={32} />
        </span>
        <div>
          <div className="text-ink text-[21px] leading-none font-bold">hello, world</div>
          <div className="text-ink-subtle mt-1 text-[11px] tracking-[0.14em]">
            개발자 프로젝트 커뮤니티
          </div>
        </div>
      </div>

      <h1 className="text-ink mt-6 mb-3 text-3xl leading-snug font-bold tracking-tight break-keep lg:mt-8 lg:text-4xl">
        다시 만나 반가워요.
        <br />
        함께 <span className="text-brand">만들어가요.</span>
      </h1>
      <p className="text-ink-muted m-0 text-[15px] leading-relaxed break-keep">
        개발자와 연결하고, 아이디어를 나누며,
        <br />
        완성한 프로젝트를 다시 세상에 소개하세요.
      </p>

      {/* 프로젝트 큐브 일러스트 — 시안 SVG를 토큰 색으로 이식 */}
      <div className="relative mx-auto my-5 w-full max-w-[260px] flex-none md:mx-0 md:my-6 md:min-h-0 md:max-w-none md:flex-1">
        <svg
          viewBox="0 0 460 560"
          role="img"
          aria-label="hello, world 프로젝트 큐브 일러스트"
          className="block h-full max-h-[420px] w-full"
        >
          <defs>
            <radialGradient id="hwGlow-login" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse
            cx="230"
            cy="502"
            rx="205"
            ry="36"
            fill="none"
            stroke="var(--color-line)"
            strokeDasharray="2 9"
          />
          <circle cx="326" cy="337" r="98" fill="url(#hwGlow-login)" />
          <path d="M230 60 L422.2 171 L230 282 L37.8 171 Z" fill="var(--color-surface)" fillOpacity="0.85" />
          <path d="M37.8 171 L230 282 L230 504 L37.8 393 Z" fill="var(--color-line)" fillOpacity="0.38" />
          <path d="M230 282 L422.2 171 L422.2 393 L230 504 Z" fill="var(--color-surface-muted)" fillOpacity="0.55" />
          <g stroke="var(--color-line)" strokeWidth="1" fill="none">
            <path d="M294.08 97 L101.88 208" />
            <path d="M358.15 134 L165.95 245" />
            <path d="M165.92 97 L358.12 208" />
            <path d="M101.85 134 L294.05 245" />
            <path d="M101.88 208 L101.88 430" />
            <path d="M165.95 245 L165.95 467" />
            <path d="M37.8 245 L230 356" />
            <path d="M37.8 319 L230 430" />
            <path d="M294.07 245 L294.07 467" />
            <path d="M358.13 208 L358.13 430" />
            <path d="M230 356 L422.2 245" />
            <path d="M230 430 L422.2 319" />
          </g>
          <g stroke="var(--color-ink-subtle)" strokeWidth="1.6" fill="none" strokeLinejoin="round">
            <path d="M230 60 L422.2 171 L422.2 393 L230 504 L37.8 393 L37.8 171 Z" />
            <path d="M422.2 171 L230 282 L37.8 171" />
            <path d="M230 282 L230 504" />
          </g>
          <path
            d="M294.07 319 L358.14 282 L358.14 356 L294.07 393 Z"
            fill="var(--color-brand)"
            fillOpacity="0.18"
            stroke="var(--color-brand)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M318 326 L339 337.5 L318 350 Z" fill="var(--color-brand-hover)" />
          <path
            d="M230 237 L230 253 M222 245 L238 245"
            stroke="var(--color-ink-subtle)"
            strokeWidth="1.4"
          />
          <text x="70" y="234" textAnchor="middle" fontSize="21" fontFamily="monospace" fill="var(--color-ink-subtle)">
            {'{ }'}
          </text>
          <text x="390" y="233" textAnchor="middle" fontSize="19" fontFamily="monospace" fill="var(--color-ink-subtle)">
            {'</>'}
          </text>
          <circle cx="64" cy="118" r="3" fill="var(--color-brand)" />
          <circle cx="418" cy="94" r="2.5" fill="var(--color-brand)" fillOpacity="0.7" />
          <circle cx="398" cy="474" r="3" fill="var(--color-brand)" />
          <circle cx="50" cy="452" r="2" fill="var(--color-line-strong)" />
        </svg>
      </div>

      <div className="mt-auto grid grid-cols-3 items-center gap-3">
        <StatCell
          first
          label="개발자"
          value="1.2만+"
          icon={
            <>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </>
          }
        />
        <StatCell
          label="공유 프로젝트"
          value="1.4만+"
          icon={
            <>
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </>
          }
        />
        <StatCell
          label="토론"
          value="8천+"
          icon={<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />}
        />
      </div>
    </>
  )
}

export default BrandPanel
