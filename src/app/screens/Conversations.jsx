import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '../../components/Button.jsx'
import { Icon } from '../../components/icons.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { useCalm } from '../../motion/preference.jsx'
import { spring } from '../../motion/system.js'
import { recordingSupported, scriptLanguage } from '../../lib/speech.js'
import { useVoiceCapture } from '../hooks/useVoiceCapture.js'
import { useApp } from '../state.jsx'
import { Notice, SpeakButton } from '../ui.jsx'

const QUICK = ['yes', 'no', 'wait', 'again', 'understand', 'thanks']

const MODES = ['practice', 'person']

export function Conversations() {
  const calm = useCalm()
  const {
    messages, composer, setComposer, sendMessage, replying, expressions, chatMode, changeChatMode,
    addPartnerMessage, say, speaking, service,
  } = useApp()
  const { t, language } = useT()
  const threadRef = useRef(null)
  const [partnerDraft, setPartnerDraft] = useState('')
  const partnerVoice = useVoiceCapture(language)
  const canRecord = Boolean(service.config?.transcription?.available) && recordingSupported()
  const listening = partnerVoice.phase === 'recording'
  const working = partnerVoice.phase === 'requesting' || partnerVoice.phase === 'processing'

  const { phase: partnerPhase, result: partnerHeard, reset: resetPartnerVoice } = partnerVoice
  useEffect(() => {
    if (partnerPhase !== 'transcript') return
    setPartnerDraft((current) => [current, partnerHeard.text].filter(Boolean).join(' '))
    resetPartnerVoice()
  }, [partnerPhase, partnerHeard, resetPartnerVoice])
  const [autoSpeak, setAutoSpeak] = useState(true)
  const lastSpoken = useRef(messages[messages.length - 1]?.id ?? null)

  useEffect(() => {
    const node = threadRef.current
    if (node) node.scrollTo({ top: node.scrollHeight, behavior: calm ? 'auto' : 'smooth' })
  }, [messages, replying, calm])

  useEffect(() => {
    const last = messages[messages.length - 1]
    if (!autoSpeak || !last || last.author !== 'me' || lastSpoken.current === last.id) return
    lastSpoken.current = last.id
    say(last.text, last.id)
  }, [messages, autoSpeak, say])

  function submit(event) {
    event.preventDefault()
    sendMessage(composer)
  }

  function submitPartner(event) {
    event.preventDefault()
    if (addPartnerMessage(partnerDraft)) setPartnerDraft('')
  }

  const partnerName = t(chatMode === 'practice' ? 'chat.maya' : 'chat.partner')

  return (
    <div className="grid gap-5">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">{t('chat.who')}</legend>
        {MODES.map((mode) => (
          <label key={mode} className={`flex min-h-[64px] cursor-pointer items-center gap-4 rounded-2xl border-2 bg-surface px-5 py-3 ${chatMode === mode ? 'border-accent shadow-glow' : 'border-line'}`}>
            <input type="radio" name="chat-mode" className="h-6 w-6 accent-accent" checked={chatMode === mode} onChange={() => changeChatMode(mode)} />
            <span>
              <span className="block text-title font-bold">{t(`chat.${mode}`)}</span>
              <span className="block text-desc text-fg-muted">{t(`chat.${mode}Detail`)}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {chatMode === 'practice' && (
        <Notice tone="demo" title={t('chat.practiceTitle')}>{t('chat.practiceNote')}</Notice>
      )}

      <section aria-label={t('chat.conversation')} className="overflow-hidden rounded-4xl border border-line bg-surface shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-ice to-accent-2 font-bold text-fg" aria-hidden="true">{partnerName[0]}</span>
            <div>
              <p className="text-title font-bold">{partnerName}</p>
              <p className="text-desc text-fg-muted">{t(chatMode === 'practice' ? 'chat.practicePartner' : 'chat.sameRoom')}</p>
            </div>
          </div>
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 text-ui font-bold">
            <input type="checkbox" className="h-6 w-6 accent-accent" checked={autoSpeak} onChange={(event) => setAutoSpeak(event.target.checked)} />
            {t('chat.autoSpeak')}
          </label>
        </div>

        <ol ref={threadRef} className="flex max-h-[52svh] min-h-[280px] flex-col gap-3 overflow-y-auto p-5" aria-live="polite" aria-label={t('chat.messages')}>
          {messages.length === 0 && (
            <li className="m-auto max-w-sm text-center text-desc text-fg-muted">{t('chat.empty')}</li>
          )}
          <AnimatePresence initial={false}>
            {messages.map((message) => {
              const mine = message.author === 'me'
              return (
                <motion.li
                  key={message.id}
                  initial={calm ? false : { opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={spring.soft}
                  className={`max-w-[min(100%,34rem)] rounded-3xl px-4 py-3 ${mine ? 'self-end rounded-br-lg bg-accent text-on-accent' : 'self-start rounded-bl-lg bg-canvas'}`}
                >
                  <p className={`flex items-center gap-2 text-meta font-bold ${mine ? 'text-on-accent/75' : 'text-fg-soft'}`}>
                    {t(mine ? 'chat.you' : message.source === 'practice' ? 'chat.practiceReply' : 'chat.partner')}
                    {speaking === message.id && (
                      <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 ${mine ? 'bg-on-accent/15' : 'bg-warm-soft text-warm-ink'}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-warm" aria-hidden="true" />
                        {t('chat.speaking')}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-speech" lang={scriptLanguage(message.text)}>{message.text}</p>
                  <div className="mt-2">
                    <SpeakButton text={message.text} id={message.id} size="md" variant={mine ? 'light' : 'line'} />
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
          {replying && (
            <li className="self-start rounded-3xl bg-canvas px-4 py-3 text-desc text-fg-muted" role="status">{t('chat.replying')}</li>
          )}
        </ol>

        <div className="border-t border-line px-5 pt-4">
          <p className="text-label font-bold text-fg-soft">{t('chat.quick')}</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-3">
            {[...QUICK.map((key) => t(`quick.${key}`)), ...expressions.slice(0, 4).map((item) => item.text)].map((text) => (
              <button key={text} type="button" onClick={() => setComposer(text)} className="min-h-[48px] max-w-[18rem] shrink-0 truncate rounded-full border-2 border-line bg-surface px-4 text-ui hover:border-accent">
                {text}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3 border-t border-line p-4 sm:flex-row">
          <label htmlFor="composer" className="sr-only">{t('chat.yourMessage')}</label>
          <textarea
            id="composer"
            rows={1}
            value={composer}
            onChange={(event) => setComposer(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                sendMessage(composer)
              }
            }}
            placeholder={t('chat.placeholder')}
            className="field min-h-[60px] flex-1 resize-none"
          />
          <Button type="submit" size="xl" disabled={!composer.trim() || replying}>
            <Icon name="send" size={18} /> {t('chat.send')}
          </Button>
        </form>
      </section>

      {chatMode === 'person' && (
        <form onSubmit={submitPartner} className="rounded-3xl border-2 border-dashed border-fg-soft/50 bg-surface/70 p-5">
          <label htmlFor="partner" className="block text-ui font-bold">{t('chat.partnerTitle')}</label>
          <p className="text-desc text-fg-muted">{t('chat.partnerHint')}</p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id="partner"
              value={partnerDraft}
              onChange={(event) => setPartnerDraft(event.target.value)}
              readOnly={listening || working}
              placeholder={listening ? t('chat.listening') : ''}
              className="field flex-1"
              autoComplete="off"
            />
            {canRecord && (
              <Button
                variant={listening ? 'dark' : 'line'}
                size="xl"
                onClick={listening ? partnerVoice.stop : partnerVoice.start}
                disabled={working}
                aria-pressed={listening}
              >
                <Icon name={listening ? 'stop' : 'mic'} size={18} />
                {t(listening ? 'chat.stopListening' : 'chat.speakReply')}
              </Button>
            )}
            <Button type="submit" size="xl" variant="dark" disabled={!partnerDraft.trim() || listening || working}>{t('chat.add')}</Button>
          </div>
          <p className="mt-2 min-h-[1.25rem] text-desc" aria-live="polite">
            {listening && <span className="flex items-center gap-2 font-bold text-warm-ink"><span className="h-2 w-2 rounded-full bg-warm" aria-hidden="true" />{t('chat.listeningPartner')}</span>}
            {working && <span className="text-fg-muted">{t('voice.whisperWriting')}</span>}
            {partnerVoice.phase === 'error' && <span className="text-danger">{t(partnerVoice.error)}</span>}
          </p>
        </form>
      )}
    </div>
  )
}
