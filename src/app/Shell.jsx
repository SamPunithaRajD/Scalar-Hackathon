import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Mark } from '../components/Brand.jsx'
import { Button } from '../components/Button.jsx'
import { Icon } from '../components/icons.jsx'
import { LANGUAGES } from '../i18n/strings.js'
import { useT } from '../i18n/i18n.jsx'
import { MotionPreference, useCalm } from '../motion/preference.jsx'
import { useTheme } from '../theme/theme.jsx'
import { ease, screenSwap, spring } from '../motion/system.js'
import { NicoReveal } from './NicoReveal.jsx'
import { AppStateProvider, useApp } from './state.jsx'
import { Feelings, Pictures } from './screens/Boards.jsx'
import { Conversations } from './screens/Conversations.jsx'
import { Expressions } from './screens/Expressions.jsx'
import { Home } from './screens/Home.jsx'
import { IntentBridge } from './screens/IntentBridge.jsx'
import { VoiceStudio } from './screens/VoiceStudio.jsx'

const NAV = [
  { id: 'home', icon: 'home', group: 'speak' },
  { id: 'voice', icon: 'mic', group: 'speak' },
  { id: 'bridge', icon: 'bridge', group: 'speak' },
  { id: 'feelings', icon: 'feelings', group: 'boards' },
  { id: 'pictures', icon: 'pictures', group: 'boards' },
  { id: 'chat', icon: 'chat', group: 'people' },
  { id: 'library', icon: 'save', group: 'people' },
]

const GROUPS = ['speak', 'boards', 'people']

const VIEWS = { home: Home, voice: VoiceStudio, bridge: IntentBridge, feelings: Feelings, pictures: Pictures, chat: Conversations, library: Expressions }

export function AppShell() {
  return (
    <AppStateProvider>
      <Preferences />
    </AppStateProvider>
  )
}

function Preferences() {
  const { settings } = useApp()
  useEffect(() => {
    document.documentElement.style.fontSize = settings.largeText ? '118%' : ''
    return () => { document.documentElement.style.fontSize = '' }
  }, [settings.largeText])
  return (
    <MotionPreference calm={settings.calm}>
      <Workspace />
      <NicoReveal />
    </MotionPreference>
  )
}

function greetingKey() {
  const hour = new Date().getHours()
  if (hour < 12) return 'greeting.morning'
  if (hour < 18) return 'greeting.afternoon'
  return 'greeting.evening'
}

function Workspace() {
  const calm = useCalm()
  const { screen, openScreen } = useApp()
  const [helpOpen, setHelpOpen] = useState(false)
  const { t } = useT()
  const View = VIEWS[screen]
  const title = t(`screen.${screen}.title`)
  const help = t(`screen.${screen}.help`)

  useEffect(() => {
    document.title = `${screen === 'home' ? t('nav.home') : title} · FoundationSpeech`
  }, [screen, title, t])

  return (
    <div className={`app-wash min-h-[100svh] font-read text-body text-fg ${calm ? 'calm' : ''}`}>
      <a className="skip-link" href="#app-content">{t('nav.skip')}</a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-line bg-surface/70 backdrop-blur-xl lg:flex">
        <a href="/" className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-5" aria-label={t('nav.website')}>
          <Mark size={28} />
          <span lang="en" className="font-mono text-[0.78rem] font-semibold uppercase tracking-[0.16em]">FoundationSpeech</span>
        </a>
        <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-4 pt-5 [scrollbar-width:thin]">
          <nav aria-label={t('nav.tools')} className="grid gap-5">
            {GROUPS.map((group) => (
              <div key={group}>
                <p className="mb-1.5 px-3 font-mono text-[0.66rem] font-medium uppercase tracking-[0.2em] text-fg-soft">{t(`nav.group.${group}`)}</p>
                <div className="grid gap-0.5">
                  {NAV.filter((item) => item.group === group).map((item) => (
                    <NavButton key={item.id} item={item} active={screen === item.id} onClick={() => openScreen(item.id)} layoutGroup="side" />
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="mt-auto grid gap-3 pt-6">
            <p className="px-3 font-mono text-[0.66rem] font-medium uppercase tracking-[0.2em] text-fg-soft">{t('nav.group.prefs')}</p>
            <SettingsPanel />
            <ServiceStatus />
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <a href="/" lang="en" className="flex min-h-[44px] items-center gap-2 font-mono text-[0.8rem] font-semibold uppercase tracking-[0.14em]" aria-label={t('nav.website')}>
          <Mark size={30} /> Foundation
        </a>
        <MobileSettings />
      </header>

      <div className="lg:pl-[264px]">
        <div className="sticky top-0 z-20 hidden h-16 items-center justify-between gap-4 border-b border-line bg-canvas/75 px-8 backdrop-blur-xl lg:flex">
          <div className="flex min-w-0 items-center gap-3 text-desc">
            <span className="text-fg-soft"><Icon name="home" size={18} /></span>
            <button type="button" onClick={() => openScreen('home')} className="text-fg-muted hover:text-fg">FoundationSpeech</button>
            <span className="text-fg-soft" aria-hidden="true">/</span>
            <span className="truncate font-semibold">{t(`nav.${screen}`)}</span>
            <LiveBadge />
          </div>
          <Button variant="line" size="md" onClick={() => setHelpOpen(true)} aria-haspopup="dialog">
            <Icon name="help" size={20} /> {t('common.help')}
          </Button>
        </div>

        <div className="mx-auto max-w-[72rem] px-4 pb-32 pt-5 sm:px-8 lg:pb-16 lg:pt-8">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-[0.72rem] font-medium uppercase tracking-[0.18em] text-warm-ink">{screen === 'home' ? t(greetingKey()) : `// ${t(`nav.${screen}`)}`}</p>
              <h1 className="mt-2 text-heading font-semibold tracking-[-0.02em]">{title}</h1>
              <p id="screen-help" className="mt-1.5 text-desc text-fg-muted">{help}</p>
            </div>
            <div className="flex items-center gap-2">
              {screen === 'home' && <Today />}
              <Button className="lg:hidden" variant="line" size="md" onClick={() => setHelpOpen(true)} aria-haspopup="dialog">
                <Icon name="help" size={20} /> {t('common.help')}
              </Button>
            </div>
          </header>

          <main id="app-content" className="mt-7" aria-describedby="screen-help">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={screen} {...(calm ? {} : screenSwap)}>
                <View />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <nav aria-label={t('nav.tools')} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 gap-0.5 border-t border-line bg-surface/95 px-1 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => openScreen(item.id)}
            aria-current={screen === item.id ? 'page' : undefined}
            aria-label={t(`nav.${item.id}`)}
            className={`relative flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl text-meta font-bold ${screen === item.id ? 'text-accent' : 'text-fg-muted'}`}
          >
            {screen === item.id && <motion.span layoutId="tab-active" className="absolute inset-0 rounded-2xl bg-accent-soft" transition={spring.soft} />}
            <span className="relative"><Icon name={item.icon} size={22} /></span>
            <span className="relative max-w-full truncate [&:lang(ta)]:text-[0.625rem]" aria-hidden="true">{t(`nav.${item.id}.short`)}</span>
          </button>
        ))}
      </nav>

      <SpeakingBar />
      <Toast />
      <AnimatePresence>{helpOpen && <HelpDialog onClose={() => setHelpOpen(false)} />}</AnimatePresence>
    </div>
  )
}

function NavButton({ item, active, onClick, layoutGroup }) {
  const { t } = useT()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`relative flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-left text-ui transition-colors ${active ? 'font-semibold text-fg' : 'text-fg-muted hover:bg-surface-2/70 hover:text-fg'}`}
    >
      {active && <motion.span layoutId={`${layoutGroup}-active`} className="absolute inset-0 rounded-lg border border-line bg-surface-2" transition={spring.soft} />}
      {active && <motion.span layoutId={`${layoutGroup}-bar`} className="absolute -left-3 bottom-2.5 top-2.5 w-[3px] rounded-r-full bg-warm" transition={spring.soft} />}
      <span className={`relative ${active ? 'text-warm' : ''}`}><Icon name={item.icon} size={20} /></span>
      <span className="relative">{t(`nav.${item.id}`)}</span>
    </button>
  )
}

function LiveBadge() {
  const { service } = useApp()
  const { t } = useT()
  const tone = service.status === 'offline' ? 'bg-warning' : service.status === 'checking' ? 'bg-fg-soft' : 'bg-success'
  const label = service.status === 'offline' ? t('top.offline') : service.status === 'checking' ? t('top.checking') : t('top.local')
  return (
    <span className="ml-2 hidden items-center gap-2 rounded-full border border-line px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-fg-muted xl:inline-flex">
      <span className={`h-1.5 w-1.5 rounded-full ${tone}`} />
      {label}
    </span>
  )
}

function Today() {
  const { language } = useT()
  const date = new Date().toLocaleDateString(`${language}-IN`, { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <span className="hidden min-h-[44px] items-center gap-2 rounded-lg border border-line bg-surface/60 px-3.5 font-mono text-[0.72rem] uppercase tracking-[0.1em] text-fg-muted sm:inline-flex">
      <span className="h-1.5 w-1.5 rounded-full bg-warm" aria-hidden="true" />
      {date}
    </span>
  )
}

function Toggle({ label, icon, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-left text-ui hover:bg-surface-2/70"
    >
      <Icon name={icon} size={22} />
      <span className="flex-1">{label}</span>
      <span className={`relative h-7 w-12 rounded-full transition-colors ${checked ? 'bg-accent' : 'bg-line'}`} aria-hidden="true">
        <motion.span className="absolute top-1 h-5 w-5 rounded-full bg-white shadow" animate={{ left: checked ? 24 : 4 }} transition={spring.snappy} />
      </span>
    </button>
  )
}

function SettingsPanel() {
  const { settings, updateSettings } = useApp()
  const { theme, toggle } = useTheme()
  const { t } = useT()
  return (
    <div className="grid gap-3">
      <LanguageSwitch value={settings.language} onChange={(language) => updateSettings({ language })} />
      <div className="grid gap-1" role="group" aria-label={t('settings.group')}>
        <Toggle label={t('settings.dark')} icon="moon" checked={theme === 'dark'} onChange={toggle} />
        <Toggle label={t('settings.large')} icon="text" checked={settings.largeText} onChange={(largeText) => updateSettings({ largeText })} />
        <Toggle label={t('settings.calm')} icon="calm" checked={settings.calm} onChange={(calm) => updateSettings({ calm })} />
      </div>
    </div>
  )
}

function LanguageSwitch({ value, onChange }) {
  const { t } = useT()
  return (
    <fieldset className="px-1">
      <legend className="mb-2 px-2 text-desc text-fg-muted">{t('settings.language')} · {value === 'ta' ? 'Language' : 'மொழி'}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-canvas/60 p-1">
        {LANGUAGES.map((item) => (
          <label
            key={item.code}
            lang={item.code}
            className={`relative flex min-h-[40px] cursor-pointer items-center justify-center rounded-md text-ui focus-within:ring-2 focus-within:ring-accent ${value === item.code ? 'bg-accent font-bold text-on-accent' : 'text-fg-muted hover:text-fg'}`}
          >
            <input type="radio" name="app-language" className="sr-only" checked={value === item.code} onChange={() => onChange(item.code)} />
            {item.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function ServiceStatus() {
  const { service, refreshService, voices } = useApp()
  const { t } = useT()
  const { status, config } = service
  const transcription = config?.transcription
  const intent = config?.intent
  const server = status === 'checking'
    ? [['bg-fg-soft', t('status.connecting')]]
    : status === 'offline'
      ? [['bg-warning', t('status.offline')]]
      : [
          [transcription?.available ? 'bg-success' : 'bg-fg-soft', t(!transcription?.available ? 'status.whisperUnavailable' : transcription.state === 'ready' ? 'status.whisperReady' : 'status.whisperAvailable')],
          [intent ? 'bg-success' : 'bg-fg-soft', t('status.intentLocal')],
        ]
  const rows = [
    ...server,
    [voices.ta ? 'bg-success' : 'bg-warning', t(voices.ta ? 'status.voiceTa' : 'status.noVoiceTa')],
    [voices.en ? 'bg-success' : 'bg-warning', t(voices.en ? 'status.voiceEn' : 'status.noVoiceEn')],
  ]
  return (
    <div className="rounded-lg border border-line bg-canvas/60 p-3 text-meta" role="status">
      {rows.map(([dot, label], i) => (
        <p key={label} className={`flex items-center gap-2 ${i ? 'mt-1.5' : ''}`}>
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
          {label}
        </p>
      ))}
      {status === 'offline' && (
        <button type="button" onClick={refreshService} className="mt-2 min-h-[36px] font-bold text-accent underline underline-offset-4">
          {t('status.reconnect')}
        </button>
      )}
    </div>
  )
}

function MobileSettings() {
  const [open, setOpen] = useState(false)
  const { t } = useT()
  return (
    <div className="relative">
      <Button variant="line" size="md" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="mobile-settings">
        {t('common.settings')}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-settings"
            className="absolute right-0 top-[calc(100%+8px)] w-[min(320px,calc(100vw-2rem))] rounded-3xl border border-line bg-surface p-3 shadow-lift"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: ease.out }}
          >
            <SettingsPanel />
            <div className="mt-2"><ServiceStatus /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SpeakingBar() {
  const { speaking, hush } = useApp()
  const { t } = useT()
  return (
    <AnimatePresence>
      {speaking && (
        <motion.div
          role="status"
          className="fixed inset-x-4 bottom-[96px] z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-full bg-inverse py-2 pl-5 pr-2 text-on-inverse shadow-lift lg:inset-x-auto lg:bottom-6 lg:right-8"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.25, ease: ease.out }}
        >
          <span className="flex items-center gap-2 text-ui font-bold"><Icon name="speaker" size={20} /> {t('speaking.aloud')}</span>
          <button type="button" onClick={hush} className="flex min-h-[48px] items-center gap-2 rounded-full bg-on-inverse px-5 font-bold text-inverse">
            <Icon name="stop" size={20} /> {t('common.stop')}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Toast() {
  const { toast, dismissToast } = useApp()
  const { t } = useT()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-20 z-50 flex justify-center lg:left-[264px] lg:top-20">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-surface py-2 pl-5 pr-2 text-body shadow-lift ring-1 ring-line"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: ease.out }}
          >
            <span className="py-2">{toast.message}</span>
            {toast.action ? (
              <button type="button" onClick={toast.action.run} className="min-h-[44px] rounded-xl bg-accent-soft px-4 font-bold text-accent">{toast.action.label}</button>
            ) : (
              <button type="button" onClick={dismissToast} className="grid h-11 w-11 place-items-center rounded-xl text-fg-muted hover:bg-surface-2" aria-label={t('common.dismiss')}>
                <Icon name="close" size={22} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function HelpDialog({ onClose }) {
  const { t } = useT()
  const closeRef = useRef(null)
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement
    closeRef.current?.focus()
    function onKey(event) {
      if (event.key === 'Escape') onCloseRef.current()
      if (event.key !== 'Tab' || !panelRef.current) return
      const focusable = panelRef.current.querySelectorAll('button, a[href]')
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  const steps = [
    ['mic', t('nav.voice'), t('help.voice')],
    ['bridge', t('nav.bridge'), t('help.bridge')],
    ['check', t('help.confirm.title'), t('help.confirm')],
    ['pictures', t('help.boards.title'), t('help.boards')],
    ['save', t('nav.library'), t('help.library')],
    ['chat', t('help.language.title'), t('help.language')],
  ]

  return (
    <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-scrim/60 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="max-h-[90svh] w-full max-w-xl overflow-auto rounded-4xl bg-surface p-6 shadow-lift sm:p-8"
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.3, ease: ease.expressive }}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="help-title" className="text-subhead font-bold">{t('help.title')}</h2>
        <ol className="mt-5 grid gap-4">
          {steps.map(([icon, name, text]) => (
            <li key={name} className="flex gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent"><Icon name={icon} size={26} /></span>
              <span><strong className="block text-title">{name}</strong><span className="text-desc text-fg-muted">{text}</span></span>
            </li>
          ))}
        </ol>
        <Button ref={closeRef} className="mt-7 w-full" size="xl" onClick={onClose}>{t('common.close')}</Button>
      </motion.div>
    </motion.div>
  )
}
