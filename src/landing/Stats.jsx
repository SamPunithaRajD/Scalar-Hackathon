import { Icon } from '../components/icons.jsx'
import { RevealGroup, RevealItem } from '../components/Reveal.jsx'
import { Container, Heading, Kicker, Panel, Section } from './ui.jsx'

const STATS = [
  { icon: 'voice', value: '7.2%', label: 'Tamil character error', detail: '600 Common Voice test clips from 381 speakers. Stock Whisper: 20.2%.' },
  { icon: 'text', value: '3.0%', label: 'English word error', detail: '1,000 LibriSpeech test clips from 40 speakers.' },
  { icon: 'bridge', value: '57/60', label: 'IntentBridge first run', detail: 'Held-out labelled cases, written before the run.' },
  { icon: 'house', value: '0', label: 'Cloud AI services', detail: 'Speech, meaning and voice all run on your own server and device.' },
]

export function Stats() {
  return (
    <Section id="evidence" labelledBy="evidence-title">
      <Container className="py-20 sm:py-24">
        <div className="max-w-2xl">
          <Kicker>Evidence</Kicker>
          <Heading id="evidence-title" className="mt-4" lead="Numbers we measured," accent="not borrowed." />
        </div>
        <RevealGroup className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.07}>
          {STATS.map((stat) => (
            <RevealItem key={stat.label}>
              <Panel className="flex h-full flex-col gap-4 p-6">
                <span className="grid h-10 w-10 place-items-center rounded-md border border-warm/40 bg-warm/10 text-warm-ink"><Icon name={stat.icon} size={20} /></span>
                <p className="text-[2.6rem] font-medium leading-none tracking-[-0.04em] tabular-nums">{stat.value}</p>
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.2em] text-fg-soft">{stat.label}</p>
                <p className="mt-auto text-[0.85rem] leading-relaxed text-fg-muted">{stat.detail}</p>
              </Panel>
            </RevealItem>
          ))}
        </RevealGroup>
        <p className="mt-6 max-w-3xl font-mono text-[0.72rem] leading-relaxed text-fg-soft">
          General-speaker benchmarks on read speech, run on a laptop CPU. Not yet tested with people living with aphasia.
        </p>
      </Container>
    </Section>
  )
}
