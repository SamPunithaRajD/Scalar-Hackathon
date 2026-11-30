import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { RevealGroup, RevealItem } from '../components/Reveal.jsx'
import { useCalm } from '../motion/preference.jsx'
import { spring, stateSwap } from '../motion/system.js'
import { Container, Heading, Kicker, Panel, PrimaryLink, Section, Tag } from './ui.jsx'

const EXPRESSION = 'I… daughter… yesterday… sad.'

const MEANINGS = [
  { id: 'missed', text: 'I missed my daughter yesterday.' },
  { id: 'talk', text: 'I wanted to talk to my daughter.' },
  { id: 'sad', text: 'I felt sad yesterday.' },
]

const QUESTION = {
  text: 'What is this mostly about?',
  options: [
    { label: 'Missing her', pick: 'missed' },
    { label: 'Wanting to talk', pick: 'talk' },
    { label: 'How I felt', pick: 'sad' },
  ],
}

const STAGES = ['Heard', 'Possibilities', 'Clarify', 'Confirmed']

const PROMISES = [
  'The person’s own words are never replaced',
  'Up to three suggestions, each one rejectable',
  'One simple question when meaning is unclear',
  'Explicit confirmation before anything is spoken',
]

export function Showcase() {
  return (
    <Section id="demo" labelledBy="demo-title">
      <Container className="grid gap-14 py-24 sm:py-28 lg:grid-cols-12 lg:items-start">
        <RevealGroup className="lg:col-span-5 lg:pt-4">
          <RevealItem><Kicker>Try IntentBridge</Kicker></RevealItem>
          <RevealItem>
            <Heading id="demo-title" lead="Meaning is more than" accent="perfect words." className="mt-4" />
          </RevealItem>
          <RevealItem as="p" className="mt-6 max-w-md text-[1.02rem] leading-relaxed text-fg-muted">
            Fragmented speech becomes a few possible messages. They are suggestions, not conclusions. Pick one, reject what does not fit, or let it ask you a question.
          </RevealItem>
          <RevealItem as="ul" className="mt-8 grid gap-3">
            {PROMISES.map((item) => (
              <li key={item} className="flex items-center gap-3 font-mono text-[0.78rem] tracking-[0.02em] text-fg-muted">
                <span className="h-1.5 w-1.5 shrink-0 bg-warm" aria-hidden="true" />
                {item}
              </li>
            ))}
          </RevealItem>
          <RevealItem className="mt-10">
            <PrimaryLink href="/app?screen=bridge">Open IntentBridge</PrimaryLink>
          </RevealItem>
        </RevealGroup>
        <div className="lg:col-span-7">
          <Demo />
        </div>
      </Container>
    </Section>
  )
}

function Demo() {
  const calm = useCalm()
  const [rejected, setRejected] = useState([])
  const [selected, setSelected] = useState(null)
  const [asking, setAsking] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const visible = MEANINGS.filter((item) => !rejected.includes(item.id))
  const stage = confirmed ? 3 : asking ? 2 : 1
  const swap = calm ? {} : stateSwap

  function reset() {
    setRejected([])
    setSelected(null)
    setAsking(false)
    setConfirmed(false)
  }

  function reject(id) {
    setRejected((list) => [...list, id])
    if (selected === id) setSelected(null)
  }

  function answer(pick) {
    setRejected((list) => list.filter((id) => id !== pick))
    setSelected(pick)
    setAsking(false)
  }

  return (
    <Panel className="relative overflow-hidden p-5 shadow-[0_40px_80px_-48px_rgb(0_0_0/0.8)] sm:p-7">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgb(var(--warm)/0.12),transparent_70%)]" aria-hidden="true" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <ol className="flex flex-wrap items-center gap-1.5" aria-label="IntentBridge stages">
          {STAGES.map((label, index) => (
            <li key={label} className="flex items-center gap-1.5">
              <span
                className={`rounded px-2 py-1 font-mono text-[0.66rem] uppercase tracking-[0.14em] transition-colors ${
                  index === stage ? 'bg-warm text-on-warm' : index < stage ? 'bg-surface-2 text-fg' : 'text-fg-soft'
                }`}
                aria-current={index === stage ? 'step' : undefined}
              >
                {label}
              </span>
              {index < STAGES.length - 1 && <span className="h-px w-3 bg-line" aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <button type="button" onClick={reset} className="min-h-[40px] px-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-fg-muted underline underline-offset-4 hover:text-fg">
          Start over
        </button>
      </div>

      <div className="relative mt-5 rounded-lg border border-line border-l-warm bg-canvas/60 p-5 [border-left-width:3px]">
        <Tag>Original expression</Tag>
        <p className="mt-2 text-[clamp(1.4rem,2.6vw,1.85rem)] font-medium leading-snug tracking-[-0.02em]">“{EXPRESSION}”</p>
      </div>

      <div className="relative">
        <AnimatePresence mode="wait" initial={false}>
          {confirmed ? (
            <motion.div key="done" {...swap} className="mt-4 rounded-lg border border-warm/60 bg-warm/10 p-6">
              <p className="flex items-center gap-2 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-warm-ink">
                <span className="h-2 w-2 bg-warm" aria-hidden="true" />
                Confirmed by the person
              </p>
              <p className="mt-3 text-[1.35rem] font-medium leading-snug">{MEANINGS.find((item) => item.id === selected).text}</p>
              <p className="mt-2 text-[0.92rem] text-fg-muted">In the app, this is the moment it can be spoken aloud.</p>
            </motion.div>
          ) : asking ? (
            <motion.div key="ask" {...swap} className="mt-4 rounded-lg border border-line bg-canvas/50 p-5">
              <Tag>One question</Tag>
              <p className="mt-2 text-[1.2rem] font-medium">{QUESTION.text}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {QUESTION.options.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => answer(option.pick)}
                    className="min-h-[44px] rounded-md border border-line bg-surface/60 px-4 text-[0.95rem] transition hover:border-warm hover:bg-warm/10"
                  >
                    {option.label}
                  </button>
                ))}
                <button type="button" onClick={() => setAsking(false)} className="min-h-[44px] px-3 text-[0.9rem] text-fg-muted underline underline-offset-4">
                  Skip
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div key="choose" {...swap}>
              <p className="mb-3 mt-6 font-mono text-[0.68rem] uppercase tracking-[0.18em] text-fg-soft">Possible interpretations · suggestions only</p>
              <LayoutGroup id="showcase">
                <ul className="grid gap-2">
                  <AnimatePresence initial={false}>
                    {visible.map((item) => {
                      const active = selected === item.id
                      return (
                        <motion.li
                          key={item.id}
                          layout={!calm}
                          initial={calm ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -16, transition: { duration: 0.18 } }}
                          transition={spring.soft}
                          className="relative flex items-stretch"
                        >
                          {active && <motion.span layoutId="showcase-pick" className="absolute inset-0 rounded-lg border border-warm bg-warm/10" transition={spring.soft} />}
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelected(item.id)}
                            className={`relative flex min-h-[56px] flex-1 items-center gap-3 rounded-lg px-4 text-left text-[1rem] transition ${active ? '' : 'border border-line bg-canvas/40 hover:border-fg-soft'}`}
                          >
                            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${active ? 'border-warm' : 'border-fg-soft'}`} aria-hidden="true">
                              {active && <span className="h-2 w-2 rounded-full bg-warm" />}
                            </span>
                            {item.text}
                          </button>
                          <button
                            type="button"
                            onClick={() => reject(item.id)}
                            aria-label={`Reject: ${item.text}`}
                            className="relative ml-1 grid w-12 place-items-center rounded-lg text-fg-soft transition hover:bg-surface-2 hover:text-fg"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                          </button>
                        </motion.li>
                      )
                    })}
                  </AnimatePresence>
                </ul>
              </LayoutGroup>
              {visible.length === 0 && (
                <p className="rounded-lg border border-line bg-canvas/50 p-4 text-[0.92rem] text-fg-muted">None of these fit, and that is fine. In the app the person can retry, answer a question or type their own words.</p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => setConfirmed(true)}
                  className="inline-flex min-h-[46px] items-center rounded-md bg-warm px-5 font-mono text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-on-warm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100"
                >
                  Confirm this message
                </button>
                <button type="button" onClick={() => setAsking(true)} className="min-h-[44px] px-2 text-[0.9rem] font-medium text-warm-ink underline underline-offset-4">
                  Not sure? Ask me a question
                </button>
                {rejected.length > 0 && (
                  <button type="button" onClick={() => setRejected([])} className="min-h-[44px] px-2 text-[0.9rem] text-fg-muted underline underline-offset-4">
                    Bring back {rejected.length} rejected
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="relative mt-6 font-mono text-[0.68rem] tracking-[0.04em] text-fg-soft">Prepared demonstration. Not a live result from the engine.</p>
    </Panel>
  )
}
