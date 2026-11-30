import { Button } from '../components/Button.jsx'
import { Icon } from '../components/icons.jsx'
import { useT } from '../i18n/i18n.jsx'
import { scriptLanguage } from '../lib/speech.js'
import { useApp } from './state.jsx'

export function Card({ as: Tag = 'section', className = '', children, ...props }) {
  return (
    <Tag className={`rounded-xl border border-line bg-surface/70 p-5 sm:p-6 ${className}`} {...props}>
      {children}
    </Tag>
  )
}

export function Label({ children, className = '' }) {
  return <p className={`font-mono text-[0.7rem] font-medium uppercase tracking-[0.16em] text-fg-soft ${className}`}>{children}</p>
}

export function SpeakButton({ text, id = text, variant = 'line', size = 'lg', label, className = '' }) {
  const { speaking, say, hush, voices } = useApp()
  const { t } = useT()
  const active = speaking === id
  const language = scriptLanguage(text)
  if (text?.trim() && !voices[language]) {
    return (
      <span className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-dashed border-line px-4 text-desc text-fg-muted ${className}`} role="note">
        <Icon name="speaker" size={18} />
        {t('speak.noVoiceShort', { language: t(`language.${language}`) })}
      </span>
    )
  }
  return (
    <Button
      variant={active ? 'dark' : variant}
      size={size}
      className={className}
      disabled={!text?.trim()}
      onClick={() => (active ? hush() : say(text, id))}
      aria-label={active ? t('common.stop') : undefined}
    >
      <Icon name={active ? 'stop' : 'speaker'} size={18} />
      {active ? t('common.stop') : label ?? t('common.speak')}
    </Button>
  )
}

export function Notice({ tone = 'demo', title, children }) {
  const look = {
    demo: 'border-accent-2/40 bg-demo-soft',
    info: 'border-accent/30 bg-accent-soft',
    error: 'border-danger/30 bg-danger-soft text-danger',
    success: 'border-success/30 bg-success-soft',
  }[tone]
  return (
    <div className={`rounded-2xl border-2 px-4 py-3 text-desc ${look}`} role={tone === 'error' ? 'alert' : 'note'}>
      {title && <p className="text-ui font-bold">{title}</p>}
      <div className={title ? 'mt-1' : ''}>{children}</div>
    </div>
  )
}
