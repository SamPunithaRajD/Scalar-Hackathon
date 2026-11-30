import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent } from 'motion/react'
import { Button } from '../../components/Button.jsx'
import CrystalizedBall from '../../components/CrystalizedBall.jsx'
import { Icon } from '../../components/icons.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { recordingSupported } from '../../lib/speech.js'
import { useCalm } from '../../motion/preference.jsx'
import { stateSwap } from '../../motion/system.js'
import { useTheme } from '../../theme/theme.jsx'
import { Waveform } from '../components/Waveform.jsx'
import { useVoiceCapture } from '../hooks/useVoiceCapture.js'
import { NicoBuddy } from '../NicoBuddy.jsx'
import { useApp } from '../state.jsx'
import { Card, Label, Notice, SpeakButton } from '../ui.jsx'

function clock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function VoiceStudio() {
  const { t, language: uiLanguage } = useT()
  const { service, reviewTranscript, addExpression } = useApp()
  const transcription = service.config?.transcription
  const practicePhrases = (service.config?.practice_phrases ?? []).filter((item) => item.language === uiLanguage)
  const available = Boolean(transcription?.available) && recordingSupported()
  const [speechLanguage, setSpeechLanguage] = useState(uiLanguage)
  const capture = useVoiceCapture(speechLanguage)
  const [draft, setDraft] = useState('')
  const [origin, setOrigin] = useState('speech')
  const [typing, setTyping] = useState(false)

  useEffect(() => {
    setSpeechLanguage(uiLanguage)
  }, [uiLanguage])

  useEffect(() => {
    if (capture.phase === 'transcript') setDraft(capture.result.text)
  }, [capture.phase, capture.result])

  const { phase } = capture
  const edited = phase === 'transcript' && draft.trim() !== capture.result.text
  const sourceNote = origin === 'typed' ? t('voice.note.typed')
    : origin === 'practice' ? t('voice.note.practice')
      : t('voice.note.server', { model: capture.result.engine })
  const errorText = capture.error ? t(capture.error) : ''
  const heard = capture.result
  const percent = (value) => Math.round((value ?? 0) * 100)
  const detectedNote = origin === 'speech' && heard.requested === 'auto' && ['ta', 'en'].includes(heard.language)
    ? ` ${t('voice.note.detected', { language: t(`language.${heard.language}`), percent: percent(heard.probability) })}`
    : ''

  function listen() {
    setOrigin('speech')
    setTyping(false)
    capture.start()
  }

  function choosePractice(phrase) {
    setOrigin('practice')
    setTyping(false)
    capture.provide(phrase, 'practice')
  }

  function chooseTyped(text) {
    setOrigin('typed')
    setTyping(false)
    capture.provide(text, 'typed')
  }

  function review() {
    const kind = origin === 'speech' ? (edited ? 'edited' : 'server') : (origin === 'practice' && edited ? 'edited' : origin)
    reviewTranscript(draft, kind, capture.result.engine, capture.result.text)
  }

  return (
    <div className="grid gap-6">
      {phase === 'idle' && <LanguageChoice value={speechLanguage} onChange={setSpeechLanguage} />}

      <Card className="relative overflow-hidden text-center">
        <NicoBuddy mood={phase === 'error' ? (capture.error === 'mic.noWords' || capture.error === 'server.NO_SPEECH' ? 'puzzled' : 'sorry') : ({ idle: 'calm', requesting: 'listening', recording: 'listening', processing: 'processing', transcript: 'success' }[phase] ?? 'calm')} size={88} className="mx-auto mb-2" />
        <div aria-live="polite">
          <h2 className="text-subhead font-bold">{t(`voice.${phase}.title`)}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-body text-fg-muted">{phase === 'error' ? errorText : t(`voice.${phase}.body`)}</p>
        </div>

        {phase !== 'transcript' && (
          <MicControl capture={capture} disabled={!available && phase === 'idle'} onListen={listen} />
        )}

        <AnimatePresence mode="wait" initial={false}>
          {phase === 'recording' && (
            <motion.div key="rec" {...stateSwap} className="mx-auto mt-2 grid max-w-lg gap-4">
              <p className="text-label font-bold tabular-nums text-fg-muted" aria-label={t('voice.timeLabel', { elapsed: clock(capture.elapsed) })}>
                {t('voice.time', { elapsed: clock(capture.elapsed), max: clock(capture.maxSeconds) })}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button size="xl" variant="dark" onClick={capture.stop}><Icon name="check" size={20} /> {t('voice.finished')}</Button>
                <Button size="xl" variant="line" onClick={capture.reset}>{t('common.cancel')}</Button>
              </div>
            </motion.div>
          )}
          {phase === 'processing' && (
            <motion.div key="proc" {...stateSwap} className="mx-auto mt-2 max-w-md" role="status">
              <div className="relative h-2 overflow-hidden rounded-full bg-accent-soft">
                <motion.div
                  className="absolute inset-y-0 w-1/3 rounded-full bg-accent"
                  initial={{ left: '-33%' }}
                  animate={{ left: '100%' }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                />
              </div>
              <p className="mt-3 text-desc text-fg-muted">{t('voice.whisperWriting')}</p>
              {transcription?.state === 'download_on_first_use' && (
                <p className="mt-1 text-label text-fg-soft">{t('voice.firstDownload')}</p>
              )}
              <Button variant="quiet" className="mt-2" onClick={capture.reset}>{t('common.cancel')}</Button>
            </motion.div>
          )}
          {phase === 'error' && (
            <motion.div key="err" {...stateSwap} className="mt-2 flex flex-wrap justify-center gap-3">
              <Button size="xl" onClick={listen}><Icon name="refresh" size={18} /> {t('common.tryAgain')}</Button>
              <Button size="xl" variant="line" onClick={() => setTyping(true)}><Icon name="edit" size={18} /> {t('voice.typeInstead')}</Button>
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'idle' && !available && (
          <div className="mx-auto mt-6 max-w-lg text-left">
            <Notice tone="info" title={t('voice.unavailable.title')}>{t('voice.unavailable.body')}</Notice>
          </div>
        )}

        {phase === 'transcript' && (
          <motion.div {...stateSwap} className="mx-auto mt-6 max-w-2xl text-left">
            <label htmlFor="heard" className="block text-ui font-bold">{t('voice.wordsHeard')} <span className="font-normal text-fg-muted">{t('voice.canChange')}</span></label>
            <textarea id="heard" value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} className="field mt-2 min-h-[110px] text-speech" />
            <p className="mt-2 text-desc text-fg-muted">
              {edited ? t('voice.edited') : ''}{sourceNote}{detectedNote}
            </p>
            {origin === 'speech' && heard.requested === 'en' && heard.suggested === 'ta' && (
              <div className="mt-4">
                <Notice tone="info" title={t('voice.soundsTamil.title', { percent: percent(heard.suggestedProbability) })}>
                  <p>{t('voice.soundsTamil.body')}</p>
                  <Button size="md" variant="line" className="mt-3" onClick={() => capture.retranscribe('ta')}>{t('voice.soundsTamil.use')}</Button>
                </Notice>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button size="xl" onClick={review} disabled={!draft.trim()}>{t('voice.findMeaning')} <Icon name="arrow" size={18} /></Button>
              <SpeakButton text={draft} id="studio-draft" size="xl" label={t('voice.speakBack')} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5">
              <Button variant="quiet" onClick={() => addExpression(draft)} disabled={!draft.trim()}>{t('voice.saveExpression')}</Button>
              <Button variant="quiet" onClick={capture.reset}>{t('voice.startAgain')}</Button>
            </div>
          </motion.div>
        )}
      </Card>

      {(phase === 'idle' || phase === 'error') && (
        <Card>
          {typing ? (
            <TypeInstead onDone={chooseTyped} onCancel={() => setTyping(false)} />
          ) : (
            <>
              <Label>{t('voice.otherWays')}</Label>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <AltButton icon="edit" title={t('voice.typeInstead')} detail={t('voice.typeInsteadDetail')} onClick={() => setTyping(true)} />
                {practicePhrases.map((item) => (
                  <AltButton key={item.text} icon="star" title={t('voice.practice')} detail={`“${item.text}”`} onClick={() => choosePractice(item.text)} />
                ))}
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  )
}

function LanguageChoice({ value, onChange }) {
  const { t } = useT()
  const options = ['ta', 'en', 'auto']
  return (
    <fieldset>
      <legend className="mb-2 text-ui font-bold">{t('voice.speechLanguage')}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((code) => (
          <label
            key={code}
            className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-ui ${value === code ? 'border-accent bg-accent-soft font-bold text-accent' : 'border-line bg-surface text-fg-muted'}`}
          >
            <input type="radio" name="speech-language" className="h-5 w-5 accent-accent" checked={value === code} onChange={() => onChange(code)} />
            {t(`voice.lang.${code}`)}
          </label>
        ))}
      </div>
      {value === 'auto' && <p className="mt-2 text-label text-warning">{t('voice.autoWarning')}</p>}
    </fieldset>
  )
}

function MicControl({ capture, disabled, onListen }) {
  const calm = useCalm()
  const { t } = useT()
  const { theme } = useTheme()
  const { phase, level, analyser } = capture
  const recording = phase === 'recording'
  const waiting = phase === 'requesting' || phase === 'processing'
  const idle = !recording && !waiting
  const activity = useSpeechActivity(level, recording && Boolean(analyser))
  const press = recording ? capture.stop : idle ? onListen : undefined
  const label = recording ? t('voice.stop') : waiting ? t('voice.status.wait') : t('voice.start')

  return (
    <div className="my-6 flex flex-col items-center gap-3">
      <motion.button
        type="button"
        onClick={press}
        disabled={waiting || (idle && disabled)}
        aria-label={label}
        aria-pressed={recording}
        whileTap={calm ? undefined : { scale: 0.96 }}
        animate={calm ? undefined : { scale: recording ? 1.04 : 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="relative grid h-[280px] w-[280px] max-w-[80vw] place-items-center rounded-full disabled:cursor-not-allowed max-sm:h-[240px] max-sm:w-[240px]"
      >
        <CrystalizedBall
          preset="nebula"
          color={phase === 'error' ? '#FF8A8A' : theme === 'light' ? '#8659E8' : '#A88BFF'}
          theme={theme === 'light' ? 'light' : 'dark'}
          size={0.9}
          particleCount={9000}
          crackle={recording ? 0.8 : waiting ? 0.5 : 0.3}
          flares={recording ? 0.65 : 0.35}
          sparks={recording ? 0.6 : 0.2}
          speed={recording ? 1.1 : 0.6}
          level={recording ? level : undefined}
          hoverStrength={0.5}
        />
        <AnimatePresence initial={false}>
          {idle && (
            <motion.span
              key="mic"
              className="pointer-events-none absolute inset-0 grid place-items-center"
              initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={calm ? { opacity: 0 } : { opacity: 0, scale: 1.6, filter: 'blur(6px)' }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
            >
              <span className={`grid h-[76px] w-[76px] place-items-center rounded-full backdrop-blur-sm ${
                theme === 'light' ? 'bg-white/70 text-accent' : 'bg-white/10 text-white'
              } shadow-[0_0_40px_-6px_rgb(var(--accent-2)/0.9)]`}>
                <Icon name="mic" size={38} />
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
      <Waveform analyser={analyser} active={recording} />
      <p className="flex min-h-[1.75rem] items-center gap-2 text-desc font-bold" aria-live="polite">
        <StatusLine phase={phase} activity={activity} metered={Boolean(analyser)} />
      </p>
    </div>
  )
}

function StatusLine({ phase, activity, metered }) {
  const { t } = useT()
  if (phase === 'requesting') return t('voice.status.requesting')
  if (phase === 'processing') return t('voice.status.wait')
  if (phase !== 'recording') return t('voice.status.press')
  if (!metered) return t('voice.status.listening')
  if (activity === 'speaking') {
    return <><span className="h-2 w-2 rounded-full bg-warm" aria-hidden="true" />{t('voice.status.hearing')}</>
  }
  if (activity === 'long-silence') {
    return <span className="text-warning">{t('voice.status.silent')}</span>
  }
  return <span className="font-normal text-fg-muted">{t('voice.status.pause')}</span>
}

function useSpeechActivity(level, watching) {
  const [activity, setActivity] = useState(null)
  const lastHeard = useRef(0)

  useMotionValueEvent(level, 'change', (value) => {
    if (value > 0.06) lastHeard.current = Date.now()
  })

  useEffect(() => {
    if (!watching) {
      setActivity(null)
      return undefined
    }
    lastHeard.current = 0
    const started = Date.now()
    const timer = setInterval(() => {
      const now = Date.now()
      if (lastHeard.current && now - lastHeard.current < 700) setActivity('speaking')
      else if (now - (lastHeard.current || started) > 5000) setActivity('long-silence')
      else setActivity('silence')
    }, 250)
    return () => clearInterval(timer)
  }, [watching])

  return activity
}

function AltButton({ icon, title, detail, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-[76px] items-center gap-4 rounded-2xl border-2 border-line bg-surface p-4 text-left hover:border-accent">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Icon name={icon} size={18} /></span>
      <span>
        <span className="block text-title font-bold">{title}</span>
        <span className="block text-desc text-fg-muted">{detail}</span>
      </span>
    </button>
  )
}

function TypeInstead({ onDone, onCancel }) {
  const { t } = useT()
  const [text, setText] = useState('')
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (text.trim()) onDone(text) }}>
      <label htmlFor="typed" className="block text-ui font-bold">{t('voice.typeTitle')}</label>
      <p className="text-desc text-fg-muted">{t('voice.typeHint')}</p>
      <textarea id="typed" autoFocus value={text} onChange={(event) => setText(event.target.value)} rows={3} className="field mt-3 min-h-[110px]" />
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="submit" size="xl" disabled={!text.trim()}>{t('voice.useWords')}</Button>
        <Button variant="line" size="xl" onClick={onCancel}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}
