import { Icon } from '../components/icons.jsx'
import { RevealGroup, RevealItem } from '../components/Reveal.jsx'
import { Mark } from '../components/Brand.jsx'
import { Container, GhostLink, Heading, Kicker, Panel, PrimaryLink, Section, Tag } from './ui.jsx'

const SAFEGUARDS = [
  'Nothing is spoken or sent until the person picks a suggestion and confirms it.',
  'Every suggestion says what it is based on: their words, their answer or a saved phrase.',
  'The chosen language is never changed silently. The app offers; the person decides.',
  'Audio and text stay on the FoundationSpeech server. No outside AI service is called.',
]

const OUTSTANDING = [
  'Testing with people living with aphasia',
  'Review of the Tamil wording by native speakers and speech therapists',
  'Noisy rooms and conversational speech from many speakers',
  'Indian-accented English accuracy',
]

export function Trust() {
  return (
    <Section id="trust" labelledBy="trust-title">
      <Container className="py-20 sm:py-24">
        <div className="max-w-2xl">
          <Kicker>Honest by design</Kicker>
          <Heading id="trust-title" className="mt-4" lead="A companion," accent="not a diagnosis." />
        </div>
        <RevealGroup className="mt-12 grid gap-4 lg:grid-cols-2" gap={0.08}>
          <RevealItem>
            <Panel className="h-full p-6">
              <Tag>Safeguards built in</Tag>
              <ul className="mt-5 space-y-3.5">
                {SAFEGUARDS.map((item) => (
                  <li key={item} className="flex gap-3 text-[0.92rem] leading-relaxed">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded bg-warm text-on-warm"><Icon name="check" size={13} /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </Panel>
          </RevealItem>
          <RevealItem>
            <Panel className="h-full p-6">
              <Tag>Still to be validated</Tag>
              <ul className="mt-5 space-y-3.5">
                {OUTSTANDING.map((item) => (
                  <li key={item} className="flex gap-3 text-[0.92rem] leading-relaxed text-fg-muted">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-fg-soft" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-6 font-mono text-[0.72rem] leading-relaxed text-fg-soft">
                FoundationSpeech supports communication. It is not a diagnostic or treatment tool.
              </p>
            </Panel>
          </RevealItem>
        </RevealGroup>
      </Container>
    </Section>
  )
}

export function Closing() {
  return (
    <Section labelledBy="closing-title">
      <Container className="py-24 text-center sm:py-28">
        <Kicker>Start now</Kicker>
        <h2 id="closing-title" className="mx-auto mt-5 max-w-3xl text-balance text-[clamp(2.4rem,6vw,4.6rem)] font-medium leading-[1.02] tracking-[-0.045em]">
          Say it in your own way. <span className="text-warm">We will help it land.</span>
        </h2>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <PrimaryLink href="/app?screen=voice">Start speaking</PrimaryLink>
          <GhostLink href="/app">Open the app</GhostLink>
        </div>
      </Container>
    </Section>
  )
}

const FOOTER = [
  { href: '/app?screen=voice', label: 'Voice Studio' },
  { href: '/app?screen=bridge', label: 'IntentBridge' },
  { href: '/app?screen=feelings', label: 'Feelings' },
  { href: '/app?screen=pictures', label: 'Pictures' },
]

export function Footer() {
  return (
    <footer className="border-t border-line/70">
      <Container className="flex flex-col items-center gap-5 py-10 text-center">
        <a href="/" className="flex items-center gap-2.5" aria-label="FoundationSpeech home">
          <Mark size={24} />
          <span className="font-mono text-[0.78rem] font-semibold uppercase tracking-[0.16em]">FoundationSpeech</span>
        </a>
        <nav aria-label="App" className="flex flex-wrap justify-center gap-x-3 gap-y-2 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-fg-soft">
          {FOOTER.map((link, index) => (
            <span key={link.href} className="flex items-center gap-3">
              {index > 0 && <span aria-hidden="true">//</span>}
              <a href={link.href} className="transition hover:text-fg">{link.label}</a>
            </span>
          ))}
        </nav>
        <p className="font-mono text-[0.68rem] text-fg-soft">Runs offline on your own server. Built for Tamil and English speakers living with aphasia.</p>
      </Container>
    </footer>
  )
}
