import { motion } from 'motion/react'
import { Icon } from '../../components/icons.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { useCalm } from '../../motion/preference.jsx'
import { fadeUp, press, spring, stagger } from '../../motion/system.js'
import { NicoBuddy } from '../NicoBuddy.jsx'
import { useApp } from '../state.jsx'
import { Card, Label, SpeakButton } from '../ui.jsx'

const paths = [
  { id: 'feelings', icon: 'feelings' },
  { id: 'pictures', icon: 'pictures' },
  { id: 'library', icon: 'save' },
  { id: 'chat', icon: 'chat' },
]

function when(at, t, language) {
  const minutes = Math.round((Date.now() - at) / 60000)
  if (minutes < 1) return t('time.now')
  if (minutes < 60) return t('time.minutes', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('time.hours', { n: hours })
  return new Date(at).toLocaleDateString(`${language}-IN`, { day: 'numeric', month: 'short' })
}

export function Home() {
  const calm = useCalm()
  const { openScreen, expressions, recent, stageMessage } = useApp()
  const { t, language } = useT()
  const list = calm ? {} : { variants: stagger(0.06), initial: 'hidden', animate: 'show' }
  const tap = calm ? undefined : press

  return (
    <div className="grid gap-6">
      <div className="relative">
      <motion.button
        type="button"
        onClick={() => openScreen('voice')}
        whileTap={tap}
        transition={spring.snappy}
        className="group relative flex min-h-[132px] w-full items-center gap-5 overflow-hidden rounded-3xl border border-accent/30 bg-gradient-to-br from-accent/20 via-surface to-surface p-6 text-left shadow-soft transition-colors hover:border-accent/60 sm:p-7 sm:pr-40"
      >
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-warm text-on-warm shadow-[0_12px_30px_-12px_rgb(var(--warm)/0.8)]">
          <Icon name="mic" size={30} />
        </span>
        <span className="flex-1">
          <span className="block text-subhead font-bold">{t('home.start')}</span>
          <span className="mt-1 block max-w-md text-desc text-fg-muted">{t('home.startDetail')}</span>
        </span>
      </motion.button>
        <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 sm:block">
          <NicoBuddy mood="greeting" size={96} />
        </div>
      </div>

      <motion.div className="grid grid-cols-2 gap-3 lg:grid-cols-4" {...list}>
        {paths.map((path) => (
          <motion.button
            key={path.id}
            type="button"
            variants={fadeUp}
            whileTap={tap}
            transition={spring.snappy}
            onClick={() => openScreen(path.id)}
            className="flex min-h-[112px] flex-col justify-between gap-3 rounded-3xl border border-line bg-surface p-4 text-left transition-colors hover:border-warm/60"
          >
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-warm text-on-warm shadow-[0_8px_20px_-8px_rgb(var(--warm)/0.9)]"><Icon name={path.icon} size={22} /></span>
            <span>
              <span className="block text-title font-bold">{t(`home.${path.id}`)}</span>
              <span className="block text-desc text-fg-muted">{t(`home.${path.id}Detail`)}</span>
            </span>
          </motion.button>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <Label>{t('home.recent')}</Label>
          {recent.length === 0 ? (
            <p className="mt-3 text-desc text-fg-muted">{t('home.recentEmpty')}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {recent.slice(0, 4).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-body">{item.text}</p>
                    <p className="text-meta text-fg-soft">{t(`source.${item.source}`)} · {when(item.at, t, language)}</p>
                  </div>
                  <SpeakButton text={item.text} id={`recent-${item.id}`} size="md" />
                  <button type="button" onClick={() => stageMessage(item.text)} className="min-h-[44px] px-2 text-ui font-bold text-accent underline decoration-2 underline-offset-4">
                    {t('common.use')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <Label>{t('home.saved')}</Label>
            <button type="button" onClick={() => openScreen('library')} className="min-h-[44px] text-ui font-bold text-accent underline decoration-2 underline-offset-4">
              {t('home.seeAll', { count: expressions.length })}
            </button>
          </div>
          {expressions.length === 0 ? (
            <p className="mt-3 text-desc text-fg-muted">{t('home.savedEmpty')}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {expressions.slice(0, 4).map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <p className="min-w-0 flex-1 text-body">{item.text}</p>
                  <SpeakButton text={item.text} id={`home-${item.id}`} size="md" />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
