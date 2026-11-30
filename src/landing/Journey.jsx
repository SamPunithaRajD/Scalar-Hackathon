import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { RevealGroup, RevealItem } from '../components/Reveal.jsx'
import { useCalm } from '../motion/preference.jsx'
import { ease } from '../motion/system.js'
import { AskScene, ConnectScene, SpeakScene, UnderstandScene } from './Scenes.jsx'
import { Container, Heading, Kicker, Section } from './ui.jsx'

const STEPS = [
  {
    title: 'Speak',
    body: 'Capture natural speech, even when it is incomplete. Pauses, restarts and single words are all welcome.',
    href: '/app?screen=voice',
    Scene: SpeakScene,
  },
  {
    title: 'Understand',
    body: 'IntentBridge keeps the original words and offers a few possible meanings, never one forced answer.',
    href: '/app?screen=bridge',
    Scene: UnderstandScene,
  },
  {
    title: 'Ask',
    body: 'When the words could mean different things, Nico asks one simple question instead of guessing.',
    href: '/app?screen=bridge',
    Scene: AskScene,
  },
  {
    title: 'Confirm & speak',
    body: 'The person confirms the message, then it is spoken aloud to the people who are waiting to hear it.',
    href: '/app?screen=chat',
    Scene: ConnectScene,
  },
]

function useWide() {
  const query = '(min-width: 1024px)'
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const update = () => setWide(list.matches)
    list.addEventListener('change', update)
    return () => list.removeEventListener('change', update)
  }, [])
  return wide
}

function Intro({ compact = false }) {
  return (
    <RevealGroup className="max-w-2xl">
      <RevealItem><Kicker>The experience</Kicker></RevealItem>
      <RevealItem>
        <Heading
          id="journey-title"
          lead="From fragments"
          accent="to a shared message."
          className={`mt-4 ${compact ? '!text-[clamp(2rem,min(3.4vw,6vh),3.2rem)]' : ''}`}
        />
      </RevealItem>
    </RevealGroup>
  )
}

export function Journey() {
  const calm = useCalm()
  const wide = useWide()
  return (
    <Section id="journey" labelledBy="journey-title">
      {wide && !calm ? <PinnedJourney /> : <StackedJourney />}
    </Section>
  )
}

function PinnedJourney() {
  const ref = useRef(null)
  const [active, setActive] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const fill = useTransform(scrollYProgress, [0.03, 0.97], [0, 1])
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    setActive(Math.min(STEPS.length - 1, Math.max(0, Math.floor(value * STEPS.length))))
  })

  function jump(index) {
    const node = ref.current
    if (!node) return
    const top = node.getBoundingClientRect().top + window.scrollY
    const span = node.offsetHeight - window.innerHeight
    window.scrollTo({ top: top + span * ((index + 0.5) / STEPS.length), behavior: 'smooth' })
  }

  const { Scene, href, title } = STEPS[active]

  return (
    <div ref={ref} className="relative h-[400vh]">
      <div className="sticky top-0 flex h-screen items-center pt-16">
        <Container className="grid grid-cols-12 items-center gap-10">
          <div className="col-span-5">
            <Intro compact />
            <ol className="relative mt-[5vh] space-y-1 pl-7">
              <span className="absolute bottom-3 left-0 top-3 w-px bg-line" aria-hidden="true" />
              <motion.span
                className="absolute left-0 top-3 w-[2px] origin-top bg-gradient-to-b from-warm to-accent-2"
                style={{ scaleY: fill, bottom: 12 }}
                aria-hidden="true"
              />
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <button
                    type="button"
                    onClick={() => jump(index)}
                    aria-current={active === index ? 'step' : undefined}
                    className="relative block w-full rounded-lg px-5 py-3 text-left"
                  >
                    {active === index && (
                      <motion.span
                        layoutId="journey-active"
                        className="absolute inset-0 rounded-lg border border-line bg-surface/70"
                        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
                      />
                    )}
                    <span className="relative flex items-baseline gap-4">
                      <span className={`font-mono text-[0.72rem] tracking-[0.16em] ${active === index ? 'text-warm-ink' : 'text-fg-soft'}`}>0{index + 1}</span>
                      <span className={`text-[1.6rem] font-medium tracking-[-0.03em] transition-colors ${active === index ? 'text-fg' : 'text-fg/35'}`}>{step.title}</span>
                    </span>
                    <AnimatePresence initial={false}>
                      {active === index && (
                        <motion.span
                          className="relative block overflow-hidden"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.4, ease: ease.out }}
                        >
                          <span className="block max-w-md pl-9 pt-2 text-[0.95rem] leading-relaxed text-fg-muted">{step.body}</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 30, rotateX: 8 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.55, ease: ease.expressive }}
                style={{ transformPerspective: 1200 }}
              >
                <Scene />
              </motion.div>
            </AnimatePresence>
            <div className="mx-auto mt-5 flex max-w-[min(100%,74vh)] items-center justify-between">
              <a href={href} className="inline-flex min-h-[44px] items-center gap-2 font-mono text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-warm-ink underline decoration-1 underline-offset-[6px] hover:text-fg">
                Try {title.toLowerCase()} in the app →
              </a>
              <span className="font-mono text-[0.72rem] tracking-[0.16em] text-fg-soft">0{active + 1} / 0{STEPS.length}</span>
            </div>
          </div>
        </Container>
      </div>
    </div>
  )
}

function StackedJourney() {
  return (
    <Container className="py-24 sm:py-28">
      <Intro />
      <RevealGroup className="mt-14 grid gap-12 md:grid-cols-2" gap={0.14}>
        {STEPS.map(({ title, body, href, Scene }, index) => (
          <RevealItem key={title} className="flex flex-col">
            <Scene />
            <div className="mt-6 flex items-baseline gap-3">
              <span className="font-mono text-[0.72rem] tracking-[0.16em] text-warm-ink">0{index + 1}</span>
              <h3 className="text-[1.6rem] font-medium tracking-[-0.03em]">{title}</h3>
            </div>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-fg-muted">{body}</p>
            <a href={href} className="mt-3 inline-flex min-h-[44px] items-center font-mono text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-warm-ink underline decoration-1 underline-offset-[6px]">
              Try it in the app →
            </a>
          </RevealItem>
        ))}
      </RevealGroup>
    </Container>
  )
}
