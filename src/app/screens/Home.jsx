import { motion } from 'motion/react'
import { Icon } from '../../components/icons.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { CATEGORIES, DEFAULT_CATEGORY } from '../../lib/expressions.js'
import { useCalm } from '../../motion/preference.jsx'
import { fadeUp, press, spring, stagger } from '../../motion/system.js'
import { NicoBuddy } from '../NicoBuddy.jsx'
import { useApp } from '../state.jsx'
import { SpeakButton } from '../ui.jsx'

const TOOLS = [
  { id: 'feelings', icon: 'feelings' },
  { id: 'pictures', icon: 'pictures' },
  { id: 'library', icon: 'save' },
  { id: 'chat', icon: 'chat' },
]

const FLOW = [
  { key: 'speak', icon: 'mic' },
  { key: 'choose', icon: 'bridge' },
  { key: 'confirm', icon: 'check' },
  { key: 'share', icon: 'speaker' },
]

function when(at, t, language) {
  const minutes = Math.round((Date.now() - at) / 60000)
  if (minutes < 1) return t('time.now')
  if (minutes < 60) return t('time.minutes', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('time.hours', { n: hours })
  return new Date(at).toLocaleDateString(`${language}-IN`, { day: 'numeric', month: 'short' })
}

function Panel({ title, action, className = '', children }) {
  return (
    <section className={`rounded-xl border border-line bg-surface/70 ${className}`}>
      {(title || action) && (
        <header className="flex min-h-[56px] items-center justify-between gap-3 border-b border-line px-5">
          <h2 className="text-ui font-semibold">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

function Bars({ values, tone = 'warm' }) {
  const calm = useCalm()
  const top = Math.max(1, ...values)
  const colour = tone === 'warm' ? 'bg-warm' : tone === 'accent' ? 'bg-accent' : 'bg-success'
  return (
    <span className="flex h-9 items-end gap-[3px]" aria-hidden="true">
      {values.map((value, index) => (
        <motion.span
          key={index}
          className={`w-[5px] origin-bottom rounded-sm ${colour} ${value ? '' : 'opacity-25'}`}
          style={{ height: `${Math.max(14, (value / top) * 100)}%` }}
          initial={calm ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: calm ? 0 : 0.15 + index * 0.05, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
        />
      ))}
    </span>
  )
}

function Kpi({ label, value, note, bars, tone, children }) {
  return (
    <motion.div variants={fadeUp} className="relative flex min-h-[150px] flex-col rounded-xl border border-line bg-surface/70 p-4 sm:min-h-[164px] sm:p-5">
      <div className="flex h-9 items-start justify-between gap-3">
        <p className="pt-1 text-desc leading-tight text-fg-muted">{label}</p>
        {children}
      </div>
      <p className="mt-3 flex min-h-[3rem] items-center break-words text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[clamp(1.6rem,2.6vw,2.1rem)] [&:lang(ta)]:text-[1.35rem] sm:[&:lang(ta)]:text-[clamp(1.3rem,1.9vw,1.65rem)]">{value}</p>
      <p className={`mt-2 font-mono text-[0.68rem] uppercase leading-snug tracking-[0.1em] text-fg-soft ${bars ? 'sm:pr-16' : ''}`}>{note}</p>
      {bars && <span className="absolute bottom-5 right-5"><Bars values={bars} tone={tone} /></span>}
    </motion.div>
  )
}

export function Home() {
  const calm = useCalm()
  const { openScreen, expressions, recent, stageMessage, settings, updateSettings, service } = useApp()
  const { t, language } = useT()
  const list = calm ? {} : { variants: stagger(0.06), initial: 'hidden', animate: 'show' }
  const tap = calm ? undefined : press

  const byCategory = CATEGORIES.map((name) => expressions.filter((item) => (item.category || DEFAULT_CATEGORY) === name).length)
  const groups = byCategory.filter(Boolean).length
  const sources = [...new Set(recent.map((item) => item.source))]
  const bySource = sources.length ? sources.map((name) => recent.filter((item) => item.source === name).length) : [0, 0, 0]
  const transcription = service.config?.transcription
  const engine = service.status === 'offline'
    ? t('home.kpi.offline')
    : service.status === 'checking'
      ? t('home.kpi.checking')
      : transcription?.state === 'ready' ? t('home.kpi.ready') : transcription?.available ? t('home.kpi.available') : t('home.kpi.offline')
  const engineOn = service.status === 'online' && transcription?.available
  const other = settings.language === 'ta' ? 'en' : 'ta'

  return (
    <div className="grid gap-5">
      <motion.div className="order-2 grid grid-cols-1 gap-3 sm:order-none sm:grid-cols-2 xl:grid-cols-4" {...list}>
        <Kpi label={t('home.saved')} value={expressions.length} note={t('home.kpi.savedNote', { n: groups })} bars={byCategory} tone="warm">
          <span className="text-fg-soft"><Icon name="save" size={20} /></span>
        </Kpi>
        <Kpi label={t('home.recent')} value={recent.length} note={t('home.kpi.recentNote')} bars={bySource} tone="accent">
          <span className="text-fg-soft"><Icon name="chat" size={20} /></span>
        </Kpi>
        <Kpi label={t('settings.language')} value={settings.language === 'ta' ? 'தமிழ்' : 'English'} note={t('home.kpi.languageNote')}>
          <button
            type="button"
            onClick={() => updateSettings({ language: other })}
            lang={other}
            className="-mr-1 -mt-1 min-h-[36px] rounded-md border border-line px-2.5 font-mono text-[0.68rem] uppercase tracking-[0.1em] text-fg-muted transition hover:border-warm hover:text-fg"
          >
            {other === 'ta' ? 'தமிழ்' : 'English'}
          </button>
        </Kpi>
        <Kpi label={t('home.kpi.engine')} value={engine} note={t('home.kpi.engineNote')}>
          <span className={`mt-1.5 h-2.5 w-2.5 rounded-full ${engineOn ? 'bg-success shadow-[0_0_0_4px_rgb(var(--success)/0.18)]' : 'bg-warning'}`} aria-hidden="true" />
        </Kpi>
      </motion.div>

      <div className="order-1 grid gap-5 sm:order-none lg:grid-cols-3">
        <Panel className="relative overflow-hidden lg:col-span-2">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-28 left-10 h-56 w-56 rounded-full bg-warm/10 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div className="max-w-md">
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-warm-ink">{'// '}{t('nav.voice')}</p>
                <h2 className="mt-2 text-subhead font-semibold tracking-[-0.02em]">{t('home.start')}</h2>
                <p className="mt-2 text-desc text-fg-muted">{t('home.startDetail')}</p>
              </div>
              <div className="hidden shrink-0 sm:block"><NicoBuddy mood="greeting" size={104} /></div>
            </div>
            <motion.button
              type="button"
              onClick={() => openScreen('voice')}
              whileTap={tap}
              transition={spring.snappy}
              className="group flex min-h-[64px] w-full items-center gap-4 rounded-xl bg-warm px-5 text-left text-on-warm shadow-[0_18px_40px_-18px_rgb(var(--warm)/0.9)] transition hover:brightness-105 sm:w-auto sm:self-start sm:pr-7"
            >
              <span className="relative grid h-11 w-11 place-items-center rounded-full bg-on-warm/15">
                {!calm && <span className="absolute inset-0 animate-ping rounded-full bg-on-warm/20 [animation-duration:2.4s]" aria-hidden="true" />}
                <Icon name="mic" size={24} />
              </span>
              <span className="text-title font-semibold">{t('home.start')}</span>
              <span className="ml-auto transition-transform group-hover:translate-x-1 sm:ml-2"><Icon name="arrow" size={20} /></span>
            </motion.button>
            <div>
              <p className="mb-3 font-mono text-[0.66rem] uppercase tracking-[0.18em] text-fg-soft">{t('home.flow')}</p>
              <ol className="grid grid-cols-2 gap-2">
                {FLOW.map((step, index) => (
                  <li key={step.key} className="flex min-h-[60px] min-w-0 items-center gap-3 rounded-lg border border-line bg-canvas/50 px-3 py-2.5">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ${index === FLOW.length - 1 ? 'bg-warm text-on-warm' : 'bg-surface-2 text-fg-muted'}`}>
                      <Icon name={step.icon} size={18} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[0.62rem] text-fg-soft">0{index + 1}</span>
                      <span className="block text-desc font-medium leading-tight">{t(`home.flow.${step.key}`)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Panel>

        <Panel title={t('home.tools')}>
          <motion.ul className="grid gap-1 p-2" {...list}>
            {TOOLS.map((tool) => (
              <motion.li key={tool.id} variants={fadeUp}>
                <motion.button
                  type="button"
                  whileTap={tap}
                  transition={spring.snappy}
                  onClick={() => openScreen(tool.id)}
                  className="group flex min-h-[68px] w-full items-center gap-3.5 rounded-lg px-3 text-left transition-colors hover:bg-surface-2/70"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-warm text-on-warm shadow-[0_8px_20px_-10px_rgb(var(--warm)/0.9)]">
                    <Icon name={tool.icon} size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-ui font-semibold">{t(`home.${tool.id}`)}</span>
                    <span className="block text-desc leading-snug text-fg-muted">{t(`home.${tool.id}Detail`)}</span>
                  </span>
                  <span className="text-fg-soft transition-transform group-hover:translate-x-0.5 group-hover:text-fg"><Icon name="arrow" size={18} /></span>
                </motion.button>
              </motion.li>
            ))}
          </motion.ul>
        </Panel>
      </div>

      <div className="order-3 grid gap-5 sm:order-none lg:grid-cols-5">
        <Panel title={t('home.recent')} className="lg:col-span-3">
          {recent.length === 0 ? (
            <p className="px-5 py-6 text-desc text-fg-muted">{t('home.recentEmpty')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.slice(0, 5).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 text-fg-muted">
                    <Icon name={item.source === 'Conversation' ? 'chat' : item.source === 'IntentBridge' ? 'bridge' : 'check'} size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-body">{item.text}</p>
                    <p className="mt-0.5 font-mono text-[0.68rem] uppercase tracking-[0.08em] text-fg-soft">{t(`source.${item.source}`)} · {when(item.at, t, language)}</p>
                  </div>
                  <SpeakButton text={item.text} id={`recent-${item.id}`} size="md" />
                  <button type="button" onClick={() => stageMessage(item.text)} className="min-h-[44px] px-2 text-ui font-semibold text-accent underline decoration-2 underline-offset-4">
                    {t('common.use')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={t('home.saved')}
          className="lg:col-span-2"
          action={
            <button type="button" onClick={() => openScreen('library')} className="flex min-h-[44px] items-center gap-1.5 font-mono text-[0.7rem] uppercase tracking-[0.1em] text-fg-muted hover:text-fg">
              {t('home.seeAll', { count: expressions.length })} <Icon name="arrow" size={14} />
            </button>
          }
        >
          {expressions.length === 0 ? (
            <p className="px-5 py-6 text-desc text-fg-muted">{t('home.savedEmpty')}</p>
          ) : (
            <ul className="divide-y divide-line">
              {expressions.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body">{item.text}</p>
                    <p className="mt-0.5 font-mono text-[0.66rem] uppercase tracking-[0.08em] text-fg-soft">{t(`category.${item.category || DEFAULT_CATEGORY}`)}</p>
                  </div>
                  <SpeakButton text={item.text} id={`home-${item.id}`} size="md" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
