import { Nico } from '../components/Nico.jsx'
import { RevealGroup, RevealItem } from '../components/Reveal.jsx'
import { Container, Heading, Kicker, Panel, Section, Tag } from './ui.jsx'

const BARS = [8, 14, 22, 30, 18, 34, 26, 40, 22, 30, 16, 26, 36, 20, 12, 24, 32, 18, 10, 16]

export function HowItWorks() {
  return (
    <Section id="how" labelledBy="how-title">
      <Container className="py-20 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <Kicker>How it works</Kicker>
          <Heading id="how-title" className="mt-4" lead="From fragments to a voice that is" accent="yours." />
          <p className="mx-auto mt-5 max-w-xl font-mono text-[0.86rem] leading-relaxed text-fg-muted">
            Four separate, visible steps. The person sees and corrects each one, and nothing is said until they choose it.
          </p>
        </div>

        <RevealGroup className="mt-14 grid gap-4 lg:grid-cols-3" gap={0.08}>
          <RevealItem className="lg:col-span-2">
            <Card tag="01 · Listen" title="Speak your own way" body="Whisper runs on the FoundationSpeech server: a Tamil-trained model for Tamil and Whisper small for English. Pauses and fragments are fine.">
              <div className="flex h-28 items-end justify-center gap-1.5" aria-hidden="true">
                {BARS.map((height, index) => (
                  <span key={index} className="landing-bar w-2 rounded-sm bg-gradient-to-t from-accent-2 to-warm" style={{ height, animationDelay: `${index * 70}ms` }} />
                ))}
              </div>
            </Card>
          </RevealItem>

          <RevealItem>
            <Card tag="02 · Understand" title="Finds meaning in fragments" body="A bilingual rule-based engine reads Tamil grammar, spoken Tamil and romanised Tamil. It is not a trained AI model.">
              <div className="space-y-2 font-mono text-[0.75rem]" aria-hidden="true">
                <p className="rounded-md border border-line bg-canvas/60 px-3 py-2 text-fg-muted">“magal… nethu… sogam”</p>
                <div className="flex flex-wrap gap-1.5">
                  {['daughter', 'yesterday', 'sad'].map((word) => (
                    <span key={word} className="rounded border border-warm/40 bg-warm/10 px-2 py-1 text-warm-ink">{word}</span>
                  ))}
                </div>
              </div>
            </Card>
          </RevealItem>

          <RevealItem>
            <Card tag="03 · Ask" title="One gentle question" body="When the words could mean different things, it asks one simple question instead of guessing.">
              <div className="flex items-center gap-3" aria-hidden="true">
                <Nico mood="thinking" size={74} still />
                <div className="space-y-1.5 font-mono text-[0.72rem]">
                  <p className="text-fg">What about your daughter?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {['Missing her', 'Talk to her'].map((option) => (
                      <span key={option} className="rounded-full border border-line px-2.5 py-1 text-fg-muted">{option}</span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </RevealItem>

          <RevealItem className="lg:col-span-2">
            <Card tag="04 · Confirm & speak" title="Nothing is said until you choose" body="Up to three suggestions, each labelled with what it is based on. The confirmed message is spoken by the Tamil or English voice on the device.">
              <ul className="space-y-2" aria-hidden="true">
                {[
                  { text: 'I missed my daughter yesterday.', chosen: true },
                  { text: 'I felt sad about my daughter yesterday.' },
                ].map((item) => (
                  <li key={item.text} className={`flex items-center gap-3 rounded-md border px-3 py-2.5 text-[0.88rem] ${item.chosen ? 'border-warm/60 bg-warm/10' : 'border-line bg-canvas/50'}`}>
                    <span className={`grid h-4 w-4 place-items-center rounded-full border ${item.chosen ? 'border-warm bg-warm' : 'border-fg-soft'}`} />
                    {item.text}
                  </li>
                ))}
              </ul>
              <span className="mt-3 inline-flex rounded-md bg-warm px-3 py-1.5 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-on-warm" aria-hidden="true">Yes, say it aloud</span>
            </Card>
          </RevealItem>
        </RevealGroup>
      </Container>
    </Section>
  )
}

function Card({ tag, title, body, children }) {
  return (
    <Panel className="flex h-full flex-col gap-5 p-6">
      <Tag>{tag}</Tag>
      <div className="min-h-[7rem]">{children}</div>
      <div className="mt-auto">
        <h3 className="font-mono text-[0.92rem] font-semibold uppercase tracking-[0.08em]">{title}</h3>
        <p className="mt-2 max-w-xl text-[0.88rem] leading-relaxed text-fg-muted">{body}</p>
      </div>
    </Panel>
  )
}
