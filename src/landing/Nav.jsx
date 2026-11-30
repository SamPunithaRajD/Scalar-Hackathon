import { motion, useScroll, useSpring } from 'motion/react'
import { Mark } from '../components/Brand.jsx'
import { useCalm } from '../motion/preference.jsx'
import { ThemeSwitch } from '../theme/theme.jsx'
import { Container } from './ui.jsx'

const LINKS = [
  { href: '#journey', label: 'Experience' },
  { href: '#how', label: 'How it works' },
  { href: '#demo', label: 'Demo' },
  { href: '#languages', label: 'Tamil + English' },
  { href: '#trust', label: 'Trust' },
]

function ScrollProgress() {
  const calm = useCalm()
  const { scrollYProgress } = useScroll()
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 34, mass: 0.3 })
  return (
    <motion.div
      className="absolute inset-x-0 -bottom-px h-[2px] origin-left bg-gradient-to-r from-accent-2 via-accent to-warm"
      style={{ scaleX: calm ? scrollYProgress : smooth }}
      aria-hidden="true"
    />
  )
}

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <a href="/" className="flex min-h-[44px] items-center gap-2.5" aria-label="FoundationSpeech home">
          <Mark size={28} />
          <span className="font-mono text-[0.82rem] font-semibold uppercase tracking-[0.16em]">FoundationSpeech</span>
        </a>
        <nav aria-label="Sections" className="hidden items-center gap-6 lg:flex">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-fg-muted transition hover:text-fg">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <ThemeSwitch compact className="hidden sm:inline-flex" />
          <a
            href="/app"
            className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-md bg-warm px-4 font-mono text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-on-warm transition hover:brightness-110"
          >
            Open app
          </a>
        </div>
      </Container>
      <ScrollProgress />
    </header>
  )
}
