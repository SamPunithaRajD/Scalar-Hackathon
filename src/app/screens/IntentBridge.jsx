import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Button } from '../../components/Button.jsx'
import { Icon } from '../../components/icons.jsx'
import { NicoBuddy } from '../NicoBuddy.jsx'
import { uid } from '../../lib/id.js'
import { BackendError, suggestIntent } from '../../lib/api.js'
import { useT } from '../../i18n/i18n.jsx'
import { scriptLanguage } from '../../lib/speech.js'
import { useCalm } from '../../motion/preference.jsx'
import { spring, stateSwap } from '../../motion/system.js'
import { useApp } from '../state.jsx'
import { Card, Label, Notice, SpeakButton } from '../ui.jsx'

const ORIGINS = ['server', 'typed', 'practice', 'edited']

export function IntentBridge() {
  const { transcript, reviewTranscript, openScreen, service } = useApp()
  const { t, language } = useT()
  const practicePhrases = (service.config?.practice_phrases ?? []).filter((item) => item.language === language).map((item) => item.text)

  if (!transcript.text) {
    return (
      <Card className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-soft text-accent"><Icon name="bridge" size={30} /></span>
        <h2 className="mt-4 text-subhead font-bold">{t('bridge.emptyTitle')}</h2>
        <p className="mx-auto mt-1.5 max-w-md text-body text-fg-muted">{t('bridge.emptyBody')}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button size="xl" onClick={() => openScreen('voice')}><Icon name="mic" size={18} /> {t('bridge.goVoice')}</Button>
          {practicePhrases.map((phrase) => (
            <Button key={phrase} size="xl" variant="line" onClick={() => reviewTranscript(phrase, 'practice')}>{t('bridge.try', { phrase })}</Button>
          ))}
        </div>
      </Card>
    )
  }

  return <Review key={transcript.token} />
}

function Stages({ steps, current }) {
  const { t } = useT()
  return (
    <ol className="flex flex-wrap items-center gap-1.5" aria-label={t('bridge.progress')}>
      {steps.map((label, i) => (
        <li key={label} className="flex items-center gap-1.5">
          <span
            aria-current={i === current ? 'step' : undefined}
            className={`rounded-full px-3 py-1 text-label font-bold transition-colors ${
              i === current ? 'bg-warm text-on-warm' : i < current ? 'bg-accent-soft text-accent' : 'text-fg-soft'
            }`}
          >
            {i < current && <span className="sr-only">{t('bridge.done')}</span>}
            {t(`stage.${label}`)}
          </span>
          {i < steps.length - 1 && <span className={`h-px w-4 ${i < current ? 'bg-accent' : 'bg-line'}`} aria-hidden="true" />}
        </li>
      ))}
    </ol>
  )
}

function Review() {
  const calm = useCalm()
  const { transcript, reviewTranscript, confirmMessage, stageMessage, addExpression, say, expressions, recent, voices, openScreen, celebrate } = useApp()
  const { t } = useT()
  const [status, setStatus] = useState('loading')
  const [note, setNote] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState('')
  const [cards, setCards] = useState([])
  const [rejected, setRejected] = useState([])
  const [question, setQuestion] = useState(null)
  const [answers, setAnswers] = useState([])
  const [skipped, setSkipped] = useState(false)
  const [offeredQuestion, setOfferedQuestion] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [writingOwn, setWritingOwn] = useState(false)
  const [done, setDone] = useState(null)
  const [changingWords, setChangingWords] = useState(false)
  const live = useRef(null)
  const confirmRef = useRef(null)
  const previousStatus = useRef('loading')
  const revealedFor = useRef('')
  const swap = calm ? {} : stateSwap

  const context = useMemo(() => ({
    saved_expressions: expressions.map((item) => item.text),
    recent_messages: recent.map((item) => item.text),
  }), [expressions, recent])
  const contextRef = useRef(context)
  contextRef.current = context

  const load = useCallback(async (given = []) => {
    const token = {}
    live.current = token
    setStatus('loading')
    setError('')
    setSelectedId(null)
    setEditingId(null)
    try {
      const result = await suggestIntent({ transcript: transcript.text, language: scriptLanguage(transcript.text), context: contextRef.current, answers: given })
      if (live.current !== token) return
      setNote(`note.${result.note_key}`)
      setAnalysis(result.analysis)
      setCards(result.suggestions.map((item) => ({ id: item.id, text: item.text, caption: `caption.${item.basis}`, edited: false })))
      setRejected([])
      setQuestion(result.clarification)
      setSkipped(false)
      if (result.clarification) setOfferedQuestion(true)
      setStatus('ready')
    } catch (failure) {
      if (live.current !== token) return
      setCards([])
      setError(failure instanceof BackendError ? { key: `server.${failure.code}`, message: failure.message } : { key: 'bridge.loadFailed' })
      setStatus('error')
    }
  }, [transcript.text])

  useEffect(() => {
    load()
    return () => { live.current = null }
  }, [load])

  const selected = cards.find((item) => item.id === selectedId)

  useEffect(() => {
    const from = previousStatus.current
    previousStatus.current = status
    if (from !== 'loading' || status !== 'ready' || cards.length === 0 || revealedFor.current === transcript.text) return
    revealedFor.current = transcript.text
    celebrate()
  }, [status, cards.length, transcript.text, celebrate])

  useEffect(() => {
    if (!selectedId || editingId) return undefined
    const frame = requestAnimationFrame(() => {
      confirmRef.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [selectedId, editingId, calm])

  function retry() {
    setAnswers([])
    load()
  }

  function respond(option) {
    if (option.kind === 'action') {
      if (option.id === 'pictures') openScreen('pictures')
      else if (option.id === 'again') openScreen('voice')
      else setWritingOwn(true)
      setSkipped(true)
      return
    }
    const next = [...answers, { questionId: question.id, optionId: option.id, label: option.label }]
    setAnswers(next)
    load(next)
  }

  function undoAnswer() {
    const next = answers.slice(0, -1)
    setAnswers(next)
    load(next)
  }

  function chooseOwnWords() {
    const existing = cards.find((item) => item.caption === 'caption.own')
    if (existing) {
      setSelectedId(existing.id)
      return
    }
    const card = { id: uid(), text: transcript.text, caption: 'caption.own', edited: false }
    setCards((list) => [...list, card])
    setSelectedId(card.id)
  }

  function reject(card) {
    setCards((list) => list.filter((item) => item.id !== card.id))
    setRejected((list) => [...list, card])
    if (selectedId === card.id) setSelectedId(null)
    if (editingId === card.id) setEditingId(null)
  }

  function restore() {
    setCards((list) => [...list, ...rejected])
    setRejected([])
  }

  function saveEdit(id, text) {
    setCards((list) => list.map((item) => (item.id === id ? { ...item, text, caption: 'caption.edited', edited: true } : item)))
    setEditingId(null)
    setSelectedId(id)
  }

  function addOwn(text) {
    const card = { id: uid(), text, caption: 'caption.written', edited: true }
    setCards((list) => [...list, card])
    setSelectedId(card.id)
    setWritingOwn(false)
  }

  function confirm(speakNow) {
    if (!selected) return
    const text = selected.text
    setDone({ text, spoken: false })
    confirmMessage(text)
    if (speakNow) {
      say(text, 'bridge-done').then((played) => {
        if (played) setDone((current) => (current?.text === text ? { ...current, spoken: true } : current))
      })
    }
  }

  const asking = question && !skipped && status === 'ready'
  const heard = analysis?.recognised.filter((item) => item.source === 'spoken') ?? []
  const steps = offeredQuestion ? ['Heard', 'Clarify', 'Meanings', 'Confirm', 'Spoken'] : ['Heard', 'Meanings', 'Confirm', 'Spoken']
  const at = (label) => steps.indexOf(label)
  const nico = done ? 'success' : selected ? 'confirming' : status === 'loading' ? 'thinking' : status === 'error' ? 'sorry' : cards.length === 0 ? 'puzzled' : asking ? 'asking' : 'choices'
  const current = done ? at('Spoken') : selected ? at('Confirm') : asking ? at('Clarify') : status === 'loading' ? at('Heard') : at('Meanings')
  const showRaw = transcript.raw && transcript.raw !== transcript.text
  const translated = error && t(error.key)
  const errorText = error && (translated === error.key ? error.message : translated)

  return (
    <div className="grid gap-5">

      <Stages steps={steps} current={current} />

      <div className="flex items-center gap-4 rounded-3xl bg-accent-soft/60 px-4 py-2">
        <NicoBuddy mood={nico === 'asking' ? 'thinking' : nico} size={72} />
        <p className="text-body font-bold text-fg">{t(`nico.${nico}`)}</p>
      </div>

      <Card className="border-l-[5px] border-l-accent-2">
        <Label>{t('bridge.youSaid')}</Label>
        {changingWords ? (
          <ChangeWords initial={transcript.text} onSave={(text) => { setChangingWords(false); reviewTranscript(text, 'edited', transcript.engine, transcript.raw || transcript.text) }} onCancel={() => setChangingWords(false)} />
        ) : (
          <>
            <blockquote className="mt-2 text-speech font-bold" lang={scriptLanguage(transcript.text)}>“{transcript.text}”</blockquote>
            {showRaw && <p className="mt-1 text-desc text-fg-muted">{t('bridge.originally', { raw: transcript.raw })}</p>}
            <p className="mt-1.5 text-label text-fg-soft">
              {t(ORIGINS.includes(transcript.origin) ? `origin.${transcript.origin}` : 'origin.default')}.
              {transcript.origin === 'server' && t('bridge.asRecognised')}
            </p>
            {analysis && !done && (
              <p className="mt-3 flex flex-wrap items-center gap-1.5 text-label text-fg-muted">
                <span className="font-bold">{t(heard.length ? 'bridge.recognised' : 'bridge.recognisedNone')}</span>
                {heard.map((item) => (
                  <span key={`${item.kind}-${item.concept}`} className="rounded-full bg-accent-soft px-2.5 py-0.5 font-bold text-accent" lang={scriptLanguage(item.word)}>{item.word}</span>
                ))}
                {analysis.unrecognised.length > 0 && (
                  <span className="ml-1">{t('bridge.unrecognised', { words: analysis.unrecognised.join(', ') })}</span>
                )}
              </p>
            )}
            {!done && (
              <div className="mt-4 flex flex-wrap gap-3">
                <Button variant="line" size="md" onClick={() => setChangingWords(true)}><Icon name="edit" size={18} /> {t('bridge.correct')}</Button>
                <SpeakButton text={transcript.text} id="bridge-heard" size="md" />
              </div>
            )}
          </>
        )}
      </Card>

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" {...swap}>
            <Card className="border-2 border-success/40 bg-success-soft" aria-live="polite">
              <p className="flex items-center gap-2 text-ui font-bold text-success"><Icon name="check" size={18} /> {t('bridge.confirmed')}{done.spoken ? t('bridge.spokenAloud') : ''}</p>
              <p className="mt-2 text-speech font-bold">{done.text}</p>
              <p className="mt-1.5 text-desc text-fg-muted">{t('bridge.chosen')}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <SpeakButton text={done.text} id="bridge-done" variant="primary" size="xl" label={t(done.spoken ? 'bridge.sayAgain' : 'bridge.sayAloud')} />
                <Button size="xl" variant="line" onClick={() => stageMessage(done.text)}><Icon name="chat" size={18} /> {t('bridge.useInChat')}</Button>
                <Button size="xl" variant="line" onClick={() => addExpression(done.text)}><Icon name="save" size={18} /> {t('bridge.saveIt')}</Button>
              </div>
              <Button variant="quiet" className="mt-3" onClick={() => setDone(null)}>{t('bridge.different')}</Button>
            </Card>
          </motion.div>
        ) : (
          <motion.div key="choose" {...swap} className="grid gap-5">
            {status === 'ready' && note && <Notice tone="demo" title={t('bridge.localMode')}>{t(note)}</Notice>}
            {status === 'ready' && analysis?.language_mix === 'mixed' && <Notice tone="info">{t('bridge.mixed')}</Notice>}

            <AnimatePresence initial={false}>
              {asking && (
                <motion.div key="question" {...swap}>
                  <Card className="border-warm/40">
                    <p className="flex items-center gap-2 text-label font-bold uppercase tracking-[0.08em] text-warm-ink">
                      <span className="h-2 w-2 rounded-full bg-warm" aria-hidden="true" /> {t('bridge.oneQuestion')}
                    </p>
                    <p className="mt-2 text-speech font-bold" lang={scriptLanguage(question.question)}>{question.question}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {question.options.map((option) => (
                        <Button key={option.id} variant="line" size="md" onClick={() => respond(option)}>{option.label}</Button>
                      ))}
                      <Button variant="quiet" onClick={() => setSkipped(true)}>{t('bridge.skip')}</Button>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {answers.length > 0 && (
              <p className="flex flex-wrap items-center gap-2 text-desc text-fg-muted">
                {t('bridge.answered')}
                {answers.map((item) => <span key={item.questionId} className="rounded-full bg-accent-soft px-3 py-1 font-bold text-accent">{item.label}</span>)}
                <button type="button" onClick={undoAnswer} className="min-h-[40px] px-1 font-bold text-accent underline underline-offset-4">{t('bridge.change')}</button>
              </p>
            )}

            <section aria-label={t('bridge.meanings')} aria-busy={status === 'loading'}>
              <p className="mb-3 text-ui font-bold text-fg-muted">{t('bridge.meanings')}</p>
              {status === 'loading' && (
                <div className="grid gap-3" role="status">
                  <span className="sr-only">{t('bridge.preparing')}</span>
                  {[0, 1, 2].map((i) => <div key={i} className="h-[80px] animate-pulse rounded-3xl bg-surface/70 ring-1 ring-line motion-reduce:animate-none" />)}
                </div>
              )}

              {status === 'error' && (
                <Notice tone="error" title={t('bridge.unavailable')}>
                  <p>{t('bridge.unavailableBody', { error: errorText })}</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <Button variant="line" size="md" onClick={() => load(answers)}>{t('common.tryAgain')}</Button>
                    <Button variant="line" size="md" onClick={chooseOwnWords}>{t('bridge.ownWords')}</Button>
                    <Button variant="line" size="md" onClick={() => setWritingOwn(true)}>{t('bridge.writeOwn')}</Button>
                  </div>
                </Notice>
              )}

              {status === 'ready' && (
                <LayoutGroup id="meanings">
                  <ul className="grid gap-3">
                    <AnimatePresence initial={false}>
                      {cards.map((card, index) => (
                        <MeaningCard
                          key={card.id}
                          index={index}
                          card={card}
                          selected={card.id === selectedId}
                          editing={card.id === editingId}
                          onSelect={() => { setSelectedId(card.id); setEditingId(null) }}
                          onEdit={() => setEditingId(card.id)}
                          onCancelEdit={() => setEditingId(null)}
                          onSave={(text) => saveEdit(card.id, text)}
                          onReject={() => reject(card)}
                        />
                      ))}
                    </AnimatePresence>
                  </ul>
                </LayoutGroup>
              )}

              {status === 'ready' && cards.length === 0 && (rejected.length > 0 || !asking) && (
                <p className="rounded-2xl bg-surface p-4 text-body text-fg-muted ring-1 ring-line">
                  {t(rejected.length ? 'bridge.allRejected' : 'bridge.noSuggestions')}{t('bridge.alternatives')}
                </p>
              )}

              {status === 'ready' && (
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                  <Button variant="quiet" onClick={retry}><Icon name="refresh" size={18} /> {t('bridge.askAgain')}</Button>
                  <Button variant="quiet" onClick={chooseOwnWords}><Icon name="check" size={18} /> {t('bridge.ownWords')}</Button>
                  {!writingOwn && <Button variant="quiet" onClick={() => setWritingOwn(true)}><Icon name="edit" size={18} /> {t('bridge.writeOwn')}</Button>}
                  {rejected.length > 0 && <Button variant="quiet" onClick={restore}>{t('bridge.bringBack', { count: rejected.length })}</Button>}
                </div>
              )}

              {writingOwn && (
                <Card className="mt-4">
                  <WriteOwn onSave={addOwn} onCancel={() => setWritingOwn(false)} />
                </Card>
              )}
            </section>

            <AnimatePresence>
              {selected && !editingId && (
                <motion.div ref={confirmRef} className="scroll-mb-28" {...swap}>
                  <Card className="border-2 border-accent">
                    <Label>{t('bridge.isThis')}</Label>
                    <p className="mt-2 text-speech font-bold">{selected.text}</p>
                    <p className="mt-1.5 text-desc text-fg-muted">{t('bridge.nothingShared')}</p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {voices[scriptLanguage(selected.text)] ? (
                        <Button variant="warm" size="xl" onClick={() => confirm(true)}><Icon name="speaker" size={18} /> {t('bridge.yesSay')}</Button>
                      ) : (
                        <p className="w-full text-desc text-warning">{t('speak.noVoice', { language: t(`language.${scriptLanguage(selected.text)}`) })}</p>
                      )}
                      <Button size="xl" variant="line" onClick={() => confirm(false)}><Icon name="check" size={18} /> {t('bridge.confirmOnly')}</Button>
                      <Button variant="quiet" onClick={() => setSelectedId(null)}>{t('bridge.notYet')}</Button>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function MeaningCard({ card, index, selected, editing, onSelect, onEdit, onCancelEdit, onSave, onReject }) {
  const calm = useCalm()
  const { t } = useT()
  const [draft, setDraft] = useState(card.text)

  useEffect(() => { if (editing) setDraft(card.text) }, [editing, card.text])

  return (
    <motion.li
      layout={!calm}
      initial={calm ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={calm ? { opacity: 0 } : { opacity: 0, x: -24, transition: { duration: 0.2 } }}
      transition={{ ...spring.soft, opacity: { duration: 0.3, delay: calm ? 0 : Math.min(index, 4) * 0.06 }, y: { ...spring.soft, delay: calm ? 0 : Math.min(index, 4) * 0.06 } }}
      className={`relative rounded-3xl border-2 bg-surface ${selected ? 'border-accent' : 'border-line'}`}
    >
      {selected && <motion.span layoutId="meaning-selected" className="absolute inset-0 rounded-[22px] bg-accent-soft" transition={spring.soft} aria-hidden="true" />}
      {editing ? (
        <form className="relative p-5" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) onSave(draft.trim()) }}>
          <label htmlFor={`edit-${card.id}`} className="block font-bold">{t('bridge.editMeaning')}</label>
          <textarea id={`edit-${card.id}`} autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} className="field mt-2" />
          <div className="mt-3 flex flex-wrap gap-3">
            <Button type="submit" disabled={!draft.trim()}>{t('bridge.saveChange')}</Button>
            <Button variant="line" onClick={onCancelEdit}>{t('common.cancel')}</Button>
          </div>
        </form>
      ) : (
        <div className="relative flex flex-wrap items-stretch">
          <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className="flex min-h-[80px] flex-1 items-start gap-3.5 rounded-3xl p-4 text-left"
          >
            <span className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${selected ? 'border-accent bg-accent text-on-accent' : 'border-fg-soft'}`} aria-hidden="true">
              {selected && <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.2l2.6 2.6L11 4.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </span>
            <span>
              <span className="block text-label font-bold text-fg-soft">{t(card.caption)}{selected ? t('caption.selected') : ''}</span>
              <span className="mt-0.5 block text-speech" lang={scriptLanguage(card.text)}>{card.text}</span>
            </span>
          </button>
          <div className="flex w-full gap-2 px-5 pb-4 sm:w-auto sm:flex-col sm:justify-center sm:pb-0 sm:pl-0">
            <button type="button" onClick={onEdit} className="flex min-h-[44px] items-center gap-2 rounded-full px-4 text-ui font-bold text-accent hover:bg-accent-soft" aria-label={t('bridge.editLabel', { text: card.text })}>
              <Icon name="edit" size={18} /> {t('common.edit')}
            </button>
            <button type="button" onClick={onReject} className="flex min-h-[44px] items-center gap-2 rounded-full px-4 text-ui font-bold text-danger hover:bg-danger-soft" aria-label={t('bridge.rejectLabel', { text: card.text })}>
              <Icon name="close" size={18} /> {t('bridge.reject')}
            </button>
          </div>
        </div>
      )}
    </motion.li>
  )
}

function WriteOwn({ onSave, onCancel }) {
  const { t } = useT()
  const [text, setText] = useState('')
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (text.trim()) onSave(text.trim()) }}>
      <label htmlFor="own-meaning" className="block text-ui font-bold">{t('bridge.writeTitle')}</label>
      <textarea id="own-meaning" autoFocus value={text} onChange={(event) => setText(event.target.value)} rows={2} className="field mt-2" />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button type="submit" disabled={!text.trim()}>{t('bridge.addMeaning')}</Button>
        <Button variant="line" onClick={onCancel}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}

function ChangeWords({ initial, onSave, onCancel }) {
  const { t } = useT()
  const [text, setText] = useState(initial)
  return (
    <form className="mt-3" onSubmit={(event) => { event.preventDefault(); if (text.trim()) onSave(text) }}>
      <label htmlFor="change-heard" className="block font-bold">{t('bridge.correctTitle')}</label>
      <textarea id="change-heard" autoFocus value={text} onChange={(event) => setText(event.target.value)} rows={2} className="field mt-2 text-speech" />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button type="submit" disabled={!text.trim()}>{t('bridge.useTheseWords')}</Button>
        <Button variant="line" onClick={onCancel}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}
