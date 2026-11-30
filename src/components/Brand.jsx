import { useId } from 'react'

export function Mark({ size = 34 }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6D3DCE" />
          <stop offset="1" stopColor="#8659E8" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="20" fill={`url(#${id}-g)`} />
      <path d="M8 21c3.4-7.4 6.4-7.4 9.8 0s6.4 7.4 9.8 0c1.4-3 2.6-4.4 4.4-4.6" fill="none" stroke="#F7F5FC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M10 27c2.6-3.8 4.8-3.8 7.4 0s4.8 3.8 7.4 0" fill="none" stroke="#BCA7FA" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="32.2" cy="16.4" r="2.2" fill="#FF925C" />
    </svg>
  )
}

export function Wordmark({ href = '/', onClick, tone = 'dark', label = 'FoundationSpeech home' }) {
  const sub = tone === 'light' ? 'text-ice' : 'text-fg-soft'
  const inner = (
    <>
      <Mark />
      <span className="flex flex-col leading-none">
        <span className="text-[1.08rem] font-semibold tracking-[-0.03em]">Foundation</span>
        <span className={`mt-1 text-[0.66rem] font-medium uppercase tracking-[0.22em] ${sub}`}>Speech · Aphasia</span>
      </span>
    </>
  )
  const className = 'inline-flex min-h-[44px] items-center gap-3 rounded-full text-inherit no-underline'
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} aria-label={label}>
        {inner}
      </button>
    )
  }
  return (
    <a className={className} href={href} aria-label={label}>
      {inner}
    </a>
  )
}
