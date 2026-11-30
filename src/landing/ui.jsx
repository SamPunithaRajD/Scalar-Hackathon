import { Icon } from '../components/icons.jsx'

export function Container({ className = '', children }) {
  return <div className={`relative mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>
}

export function Cross({ className = '' }) {
  return (
    <svg className={`pointer-events-none absolute h-3 w-3 text-fg-soft/60 ${className}`} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 0v12M0 6h12" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

export function Section({ id, labelledBy, className = '', children }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`relative scroll-mt-16 border-t border-line/70 ${className}`}>
      <Container className="relative">
        <Cross className="-left-1.5 -top-1.5" />
        <Cross className="-right-1.5 -top-1.5" />
      </Container>
      {children}
    </section>
  )
}

export function Kicker({ children, className = '' }) {
  return <p className={`font-mono text-[0.7rem] font-medium uppercase tracking-[0.24em] text-warm-ink ${className}`}>{'// '}{children}</p>
}

export function Tag({ children }) {
  return <span className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-fg-soft">[ {children} ]</span>
}

export function Heading({ id, lead, accent, tail = '', className = '' }) {
  return (
    <h2 id={id} className={`text-balance text-[clamp(2.1rem,4.8vw,3.6rem)] font-medium leading-[1.04] tracking-[-0.04em] ${className}`}>
      {lead} <span className="text-warm">{accent}</span>{tail}
    </h2>
  )
}

export function Panel({ as: Tag = 'div', className = '', children }) {
  return <Tag className={`rounded-xl border border-line bg-surface/60 ${className}`}>{children}</Tag>
}

export function PrimaryLink({ href, children }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-[48px] items-center gap-2 rounded-md bg-warm px-5 font-mono text-[0.8rem] font-semibold uppercase tracking-[0.08em] text-on-warm shadow-[0_10px_30px_-12px_rgb(var(--warm)/0.9)] transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm"
    >
      {children}
      <Icon name="arrow" size={16} />
    </a>
  )
}

export function GhostLink({ href, children }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-[48px] items-center gap-2 rounded-md border border-line bg-surface/40 px-5 font-mono text-[0.8rem] font-semibold uppercase tracking-[0.08em] text-fg transition hover:border-fg-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {children}
    </a>
  )
}
