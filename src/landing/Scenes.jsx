import { motion } from 'motion/react'
import { Nico } from '../components/Nico.jsx'
import { useCalm } from '../motion/preference.jsx'
import { ease } from '../motion/system.js'
import { Tag } from './ui.jsx'

const BAR_HEIGHTS = [0.2, 0.35, 0.6, 0.9, 0.55, 0.3, 0.75, 1, 0.65, 0.4, 0.2, 0.15, 0.5, 0.85, 0.7, 0.45, 0.3, 0.6, 0.95, 0.5, 0.25, 0.15, 0.35, 0.2]
const FRAGMENTS = ['I', 'daughter', 'yesterday', 'sad']

function Frame({ label, children }) {
  return (
    <div className="relative mx-auto flex aspect-[5/4] w-full max-w-[min(100%,74vh)] flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface/70 p-6 shadow-[0_40px_80px_-48px_rgb(0_0_0/0.8)] sm:p-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(70%_80%_at_50%_0%,rgb(var(--accent-2)/0.14),transparent_70%)]" aria-hidden="true" />
      <div className="relative"><Tag>{label}</Tag></div>
      <div className="relative flex flex-1 flex-col justify-between gap-5 pt-5">{children}</div>
    </div>
  )
}

export function SpeakScene() {
  const calm = useCalm()
  return (
    <Frame label="01 · Speak">
      <div className="flex items-center gap-6">
        <div className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full bg-warm text-on-warm">
          {!calm && (
            <motion.span
              className="absolute inset-0 rounded-full border-2 border-warm"
              animate={{ scale: [1, 1.4], opacity: [0.7, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: ease.out }}
            />
          )}
          <svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true"><rect x="18" y="6" width="12" height="22" rx="6" fill="none" stroke="currentColor" strokeWidth="2.6" /><path d="M12 22a12 12 0 0 0 24 0M24 34v8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
        </div>
        <div className="flex h-20 flex-1 items-center gap-[5px]">
          {BAR_HEIGHTS.map((height, index) => (
            <motion.span
              key={index}
              className="w-full rounded-sm bg-gradient-to-t from-accent-2 to-warm"
              style={{ height: `${height * 100}%` }}
              initial={calm ? false : { scaleY: 0.2 }}
              animate={calm ? undefined : { scaleY: [0.25, 1, 0.45, 0.85, 0.25] }}
              transition={calm ? undefined : { duration: 2.4, repeat: Infinity, delay: index * 0.06, ease: ease.inOut }}
            />
          ))}
        </div>
      </div>
      <div className="rounded-lg border border-line bg-canvas/70 p-4">
        <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-fg-soft">Listening at your pace</p>
        <p className="mt-1.5 text-[clamp(1.3rem,2.4vw,1.9rem)] font-medium tracking-[-0.02em]">“I… daughter… yesterday… sad.”</p>
      </div>
    </Frame>
  )
}

export function UnderstandScene() {
  const calm = useCalm()
  return (
    <Frame label="02 · Understand">
      <div>
        <p className="mb-3 font-mono text-[0.66rem] uppercase tracking-[0.2em] text-fg-soft">Heard, exactly as said</p>
        <div className="flex flex-wrap gap-2">
          {FRAGMENTS.map((word, index) => (
            <motion.span
              key={word}
              className="rounded-md border border-line bg-canvas/70 px-3.5 py-1.5 font-mono text-[0.95rem]"
              initial={calm ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: calm ? 0 : index * 0.12, duration: 0.5, ease: ease.out }}
            >
              {word}
            </motion.span>
          ))}
        </div>
      </div>
      <svg className="h-12 w-full" viewBox="0 0 400 56" preserveAspectRatio="none" aria-hidden="true">
        {[60, 150, 250, 340].map((x, index) => (
          <motion.path
            key={x}
            d={`M${x} 0 C${x} 30 200 26 200 56`}
            fill="none"
            className="stroke-warm"
            strokeWidth="1.6"
            initial={calm ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: calm ? 0 : 0.5 + index * 0.08, duration: 0.8, ease: ease.out }}
          />
        ))}
      </svg>
      <motion.div
        className="rounded-lg border border-warm/50 bg-warm/10 p-4"
        initial={calm ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: calm ? 0 : 1.1, duration: 0.6, ease: ease.out }}
      >
        <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-warm-ink">One possible meaning · yours to choose</p>
        <p className="mt-1.5 text-[clamp(1.2rem,2.2vw,1.6rem)] font-medium tracking-[-0.02em]">“I missed my daughter yesterday.”</p>
      </motion.div>
    </Frame>
  )
}

export function AskScene() {
  const calm = useCalm()
  return (
    <Frame label="03 · Ask">
      <div className="flex items-center gap-5">
        <Nico mood="thinking" size={120} still={calm} />
        <div>
          <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-fg-soft">One gentle question</p>
          <p className="mt-2 text-[clamp(1.2rem,2.2vw,1.6rem)] font-medium tracking-[-0.02em]">What about your daughter?</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {['Missing her', 'Wanting to talk', 'Worried about her', 'Something else'].map((option, index) => (
          <motion.span
            key={option}
            className={`rounded-full border px-4 py-2 text-[0.95rem] ${index === 0 ? 'border-warm bg-warm/10' : 'border-line bg-canvas/60 text-fg-muted'}`}
            initial={calm ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: calm ? 0 : 0.3 + index * 0.1, duration: 0.45, ease: ease.out }}
          >
            {option}
          </motion.span>
        ))}
      </div>
      <p className="font-mono text-[0.72rem] leading-relaxed text-fg-soft">Asked only when the words could mean different things. At most two questions per message.</p>
    </Frame>
  )
}

export function ConnectScene() {
  const calm = useCalm()
  const route = 'M70 150 C150 40 250 40 330 150'
  return (
    <Frame label="04 · Confirm & speak">
      <svg className="w-full" viewBox="0 0 400 190" aria-hidden="true">
        <defs>
          <linearGradient id="connect-route" x1="0" x2="1">
            <stop offset="0" stopColor="#8659E8" />
            <stop offset="1" stopColor="#FF925C" />
          </linearGradient>
        </defs>
        <motion.path
          d={route}
          fill="none"
          stroke="url(#connect-route)"
          strokeWidth="4"
          strokeLinecap="round"
          initial={calm ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.3, ease: ease.inOut }}
        />
        {!calm && (
          <motion.circle
            r="7"
            fill="#FF925C"
            style={{ offsetPath: `path('${route}')` }}
            initial={{ offsetDistance: '0%' }}
            animate={{ offsetDistance: '100%' }}
            transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 0.6, ease: ease.inOut, delay: 1.2 }}
          />
        )}
        <circle cx="70" cy="150" r="30" className="fill-warm" />
        <text x="70" y="156" textAnchor="middle" className="fill-on-warm" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">YOU</text>
        <circle cx="330" cy="150" r="30" className="fill-surface-2 stroke-line" strokeWidth="2" />
        <text x="330" y="156" textAnchor="middle" className="fill-fg" fontSize="15" fontWeight="600" fontFamily="JetBrains Mono, monospace">ASHA</text>
      </svg>
      <motion.div
        className="flex items-center gap-4 rounded-lg border border-line bg-canvas/70 p-4"
        initial={calm ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: calm ? 0 : 1.2, duration: 0.6, ease: ease.out }}
      >
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-warm text-on-warm">
          <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 19h7l10-8v26l-10-8H8z M31 18a8 8 0 0 1 0 12 M35 13a14 14 0 0 1 0 22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
        <div>
          <p className="font-mono text-[0.66rem] uppercase tracking-[0.2em] text-fg-soft">Confirmed, then spoken aloud</p>
          <p className="mt-0.5 text-[1rem] font-medium">Shared only after the person chooses it.</p>
        </div>
      </motion.div>
    </Frame>
  )
}
