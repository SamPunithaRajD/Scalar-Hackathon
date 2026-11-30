import { motion } from 'motion/react'
import CrystalizedBall from '../components/CrystalizedBall.jsx'
import { useCalm } from '../motion/preference.jsx'
import { ease } from '../motion/system.js'
import { useTheme } from '../theme/theme.jsx'
import { Container, Cross, GhostLink, PrimaryLink } from './ui.jsx'

const PROOF = ['Tamil CER 7.2%', 'English WER 3.0%', '0 cloud AI calls']

export function Hero() {
  const calm = useCalm()
  const { theme } = useTheme()
  const rise = (delay) => (calm
    ? {}
    : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, ease: ease.expressive, delay } })

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(60%_60%_at_50%_0%,rgb(var(--accent-2)/0.18),transparent_70%)]" aria-hidden="true" />
      <Container className="relative pb-16 pt-14 text-center sm:pt-20">
        <Cross className="-left-1.5 top-6" />
        <Cross className="-right-1.5 top-6" />

        <motion.p {...rise(0)} className="mx-auto inline-flex items-center gap-2 rounded-md border border-warm/40 bg-warm/10 px-3 py-1.5 font-mono text-[0.68rem] font-medium uppercase tracking-[0.2em] text-warm-ink">
          Offline · Tamil + English · No cloud AI
        </motion.p>

        <motion.h1 {...rise(0.08)} id="hero-title" className="mx-auto mt-7 max-w-4xl text-balance text-[clamp(2.6rem,7vw,5.4rem)] font-medium leading-[1.02] tracking-[-0.045em]">
          When words are hard to find, connection should <span className="text-warm">never be lost.</span>
        </motion.h1>

        <motion.p {...rise(0.16)} className="mx-auto mt-6 max-w-2xl font-mono text-[0.92rem] leading-relaxed text-fg-muted">
          A voice-first companion for people living with aphasia. Speak in Tamil, English or both, see exactly what was heard, choose what you meant, and say it aloud.
        </motion.p>

        <motion.div {...rise(0.24)} className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <PrimaryLink href="/app?screen=voice">Start speaking</PrimaryLink>
          <GhostLink href="#how">See how it works</GhostLink>
        </motion.div>

        <motion.div {...rise(0.34)} className="relative mx-auto mt-12 aspect-square w-full max-w-[560px]">
          <CrystalizedBall
            preset="nebula"
            color={theme === 'light' ? '#8659E8' : '#A88BFF'}
            theme={theme === 'light' ? 'light' : 'dark'}
            size={0.82}
            particleCount={12000}
            hoverStrength={0.6}
          />
          <Floating className="left-[-6%] top-[18%] -rotate-6 sm:left-[-18%]" label="Heard" text="“I… daughter… yesterday… sad.”" delay={0.7} calm={calm} />
          <Floating className="right-[-6%] top-[44%] rotate-6 sm:right-[-20%]" label="You chose" text="“I missed my daughter yesterday.”" accent delay={0.9} calm={calm} />
          <Floating className="bottom-[6%] left-[2%] -rotate-3 sm:left-[-6%]" label="Confirmed" text="Spoken aloud ✓" delay={1.1} calm={calm} />
        </motion.div>

        <motion.div {...rise(0.4)} className="mt-6">
          <p className="font-mono text-[0.66rem] uppercase tracking-[0.24em] text-fg-soft">Measured on our own tests</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-3">
            {PROOF.map((item) => (
              <li key={item} className="rounded-md border border-line bg-surface/50 px-3.5 py-2 font-mono text-[0.72rem] font-medium uppercase tracking-[0.12em] text-fg">
                {item}
              </li>
            ))}
          </ul>
        </motion.div>
      </Container>
    </section>
  )
}

function Floating({ className, label, text, accent = false, delay, calm }) {
  return (
    <motion.div
      className={`absolute z-10 max-w-[230px] rounded-lg border px-4 py-3 text-left shadow-[0_24px_60px_-28px_rgb(0_0_0/0.8)] backdrop-blur-sm ${
        accent ? 'border-warm/50 bg-canvas/90' : 'border-line bg-surface/85'
      } ${className}`}
      initial={calm ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: ease.expressive, delay: calm ? 0 : delay }}
      aria-hidden="true"
    >
      <span className={`block font-mono text-[0.62rem] uppercase tracking-[0.2em] ${accent ? 'text-warm-ink' : 'text-fg-soft'}`}>{label}</span>
      <span className="mt-1 block text-[0.9rem] font-medium leading-snug">{text}</span>
    </motion.div>
  )
}
