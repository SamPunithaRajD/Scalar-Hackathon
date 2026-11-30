import { RevealGroup, RevealItem } from '../components/Reveal.jsx'
import { Container, Heading, Kicker, Panel, Section, Tag } from './ui.jsx'

const EXAMPLES = [
  { tag: 'Tamil script', said: 'எனக்கு தண்ணி வேணும்', shown: ['எனக்குத் தண்ணி வேணும்.', 'தண்ணி கொஞ்சம் குடுங்க.'] },
  { tag: 'Romanised Tamil', said: 'vanakkam, eppadi irukinga', shown: ['வணக்கம்! எப்படி இருக்கீங்க?', 'Hello! How are you?'] },
  { tag: 'Fragmented English', said: 'I… daughter… yesterday… sad.', shown: ['I felt sad about my daughter yesterday.', 'I missed my daughter yesterday.'] },
]

const FEATURES = [
  'Spoken and written Tamil',
  'Tamil grammar aware',
  'Romanised Tamil',
  'Urgent phrases first',
  'Language never switched silently',
  'Tamil and English voices',
]

export function Languages() {
  return (
    <Section id="languages" labelledBy="languages-title">
      <Container className="py-20 sm:py-24">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <Kicker>Built for Tamil</Kicker>
            <Heading id="languages-title" className="mt-4" lead="Understood the way" accent="people speak." />
          </div>
          <p className="max-w-sm font-mono text-[0.8rem] leading-relaxed text-fg-muted lg:text-right">
            Tamil in its own script, Tamil typed in English letters, English, and the mix in between. Replies keep the person’s own register.
          </p>
        </div>

        <RevealGroup className="mt-12 grid gap-4 md:grid-cols-3" gap={0.08}>
          {EXAMPLES.map((example) => (
            <RevealItem key={example.tag}>
              <Panel className="flex h-full flex-col gap-4 p-6">
                <Tag>{example.tag}</Tag>
                <div>
                  <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-fg-soft">Said</p>
                  <p className="mt-1.5 rounded-md border border-line bg-canvas/60 px-3 py-2.5 font-mono text-[0.85rem]">{example.said}</p>
                </div>
                <div>
                  <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-warm-ink">Suggested</p>
                  <ul className="mt-1.5 space-y-1.5">
                    {example.shown.map((line) => (
                      <li key={line} className="rounded-md border border-warm/30 bg-warm/5 px-3 py-2.5 text-[0.95rem] font-medium">{line}</li>
                    ))}
                  </ul>
                </div>
              </Panel>
            </RevealItem>
          ))}
        </RevealGroup>

        <ul className="mt-8 flex flex-wrap gap-2.5">
          {FEATURES.map((feature) => (
            <li key={feature} className="rounded-md border border-line bg-surface/40 px-3.5 py-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-fg-muted">
              {feature}
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  )
}
