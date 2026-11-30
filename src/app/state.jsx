import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { fetchConfig } from '../lib/api.js'
import { cleanExpression, DEFAULT_CATEGORY, loadExpressions, localiseStarters, saveExpressions } from '../lib/expressions.js'
import { uid } from '../lib/id.js'
import { LanguageContext, languageInfo, preferredLanguage, translate } from '../i18n/i18n.jsx'
import { speak, stopSpeaking, watchVoices } from '../lib/speech.js'
import { practiceReply } from '../lib/practice.js'
import { load, save } from '../lib/storage.js'

export const SCREENS = ['home', 'voice', 'bridge', 'feelings', 'pictures', 'chat', 'library']
const SETTINGS_KEY = 'foundation.settings.v1'
const RECENT_KEY = 'foundation.recent.v1'

const AppState = createContext(null)

function screenFromUrl() {
  const value = new URLSearchParams(window.location.search).get('screen')
  return SCREENS.includes(value) ? value : 'home'
}

function greetingMessage(language) {
  return { id: 'welcome', author: 'partner', text: translate(language, 'chat.welcome'), source: 'practice' }
}

export function AppStateProvider({ children }) {
  const [screen, setScreen] = useState(screenFromUrl)
  const [settings, setSettings] = useState(() => ({ largeText: false, calm: false, language: preferredLanguage(), ...load(SETTINGS_KEY, {}) }))
  const [voices, setVoices] = useState({ ta: false, en: false })
  const languageRef = useRef(settings.language)
  languageRef.current = settings.language
  const tr = useCallback((key, vars) => translate(languageRef.current, key, vars), [])
  const [service, setService] = useState({ status: 'checking', config: null })
  const [transcript, setTranscript] = useState({ text: '', raw: '', origin: '', engine: '', token: 0 })
  const [confirmed, setConfirmed] = useState('')
  const [recent, setRecent] = useState(() => load(RECENT_KEY, []))
  const [expressions, setExpressions] = useState(() => localiseStarters(loadExpressions(settings.language), settings.language))
  const [chatMode, setChatMode] = useState('practice')
  const [messages, setMessages] = useState(() => [greetingMessage(settings.language)])
  const [replying, setReplying] = useState(false)
  const [composer, setComposer] = useState('')
  const [speaking, setSpeaking] = useState(null)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(0)

  useEffect(() => watchVoices(setVoices), [])

  useEffect(() => {
    document.documentElement.lang = settings.language
    setExpressions((list) => localiseStarters(list, settings.language))
  }, [settings.language])

  useEffect(() => {
    let alive = true
    fetchConfig()
      .then((config) => alive && setService({ status: 'online', config }))
      .catch(() => alive && setService({ status: 'offline', config: null }))
    return () => {
      alive = false
      stopSpeaking()
      window.clearTimeout(toastTimer.current)
    }
  }, [])

  useEffect(() => saveExpressions(expressions), [expressions])
  useEffect(() => save(SETTINGS_KEY, settings), [settings])
  useEffect(() => save(RECENT_KEY, recent), [recent])

  useEffect(() => {
    const onPop = () => setScreen(screenFromUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const [reveal, setReveal] = useState(0)
  const celebrate = useCallback(() => setReveal(Date.now()), [])
  const endReveal = useCallback(() => setReveal(0), [])

  const notify = useCallback((message, action) => {
    setToast({ id: uid(), message, action })
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), action ? 6000 : 3400)
  }, [])

  const screenRef = useRef(screen)
  screenRef.current = screen

  const openScreen = useCallback((next) => {
    if (!SCREENS.includes(next) || screenRef.current === next) return
    window.history.pushState({}, '', next === 'home' ? '/app' : `/app?screen=${next}`)
    window.scrollTo({ top: 0 })
    setScreen(next)
  }, [])

  const say = useCallback(async (text, key = text) => {
    try {
      return await speak(text, { onStart: () => setSpeaking(key) })
    } catch (error) {
      notify(tr(error.key ?? 'speak.failed', { language: tr(`language.${error.language ?? 'en'}`) }))
      return false
    } finally {
      setSpeaking((current) => (current === key ? null : current))
    }
  }, [notify, tr])

  const hush = useCallback(() => {
    stopSpeaking()
    setSpeaking(null)
  }, [])

  const remember = useCallback((text, source) => {
    setRecent((list) => [{ id: uid(), text, source, at: Date.now() }, ...list.filter((item) => item.text !== text)].slice(0, 6))
  }, [])

  const confirmMessage = useCallback((text) => {
    setConfirmed(text)
    remember(text, 'IntentBridge')
  }, [remember])

  const reviewTranscript = useCallback((text, origin, engine = '', raw = '') => {
    setTranscript((current) => ({ text: text.trim(), raw: raw.trim(), origin, engine, token: current.token + 1 }))
    setConfirmed('')
    openScreen('bridge')
  }, [openScreen])

  const stageMessage = useCallback((text) => {
    setComposer(text)
    openScreen('chat')
  }, [openScreen])

  const sendMessage = useCallback(async (text) => {
    const clean = text.trim()
    if (!clean) return
    setMessages((current) => [...current, { id: uid(), author: 'me', text: clean }])
    setComposer('')
    remember(clean, 'Conversation')
    if (chatMode !== 'practice') return
    setReplying(true)
    await new Promise((resolve) => setTimeout(resolve, 700))
    setReplying(false)
    setMessages((current) => [...current, { id: uid(), author: 'partner', text: practiceReply(clean, languageRef.current), source: 'practice' }])
  }, [chatMode, remember])

  const addPartnerMessage = useCallback((text) => {
    const clean = text.trim()
    if (!clean) return false
    setMessages((current) => [...current, { id: uid(), author: 'partner', text: clean, source: 'person' }])
    return true
  }, [])

  const changeChatMode = useCallback((mode) => {
    setChatMode(mode)
    setMessages(mode === 'practice' ? [greetingMessage(languageRef.current)] : [])
  }, [])

  const addExpression = useCallback((text, category = DEFAULT_CATEGORY) => {
    const clean = cleanExpression(text)
    if (!clean) return false
    setExpressions((current) => [{ id: uid(), text: clean, category, createdAt: Date.now() }, ...current])
    notify(tr('toast.saved'))
    return true
  }, [notify, tr])

  const updateExpression = useCallback((id, changes) => {
    const clean = cleanExpression(changes.text ?? '')
    if (!clean) return false
    setExpressions((current) => current.map((item) => (item.id === id ? { ...item, ...changes, text: clean } : item)))
    notify(tr('toast.updated'))
    return true
  }, [notify, tr])

  const removeExpression = useCallback((id) => {
    let removed = null
    let index = -1
    setExpressions((current) => {
      index = current.findIndex((item) => item.id === id)
      removed = current[index] ?? null
      return current.filter((item) => item.id !== id)
    })
    notify(tr('toast.deleted'), {
      label: tr('common.undo'),
      run: () => {
        if (!removed) return
        setExpressions((current) => {
          const next = [...current]
          next.splice(Math.max(0, index), 0, removed)
          return next
        })
        setToast(null)
      },
    })
  }, [notify, tr])

  const refreshService = useCallback(async () => {
    setService((current) => ({ ...current, status: 'checking' }))
    try {
      setService({ status: 'online', config: await fetchConfig() })
    } catch {
      setService({ status: 'offline', config: null })
    }
  }, [])

  const updateSettings = useCallback((changes) => setSettings((current) => ({ ...current, ...changes })), [])

  const value = useMemo(() => ({
    screen,
    openScreen,
    settings,
    updateSettings,
    language: settings.language,
    speechTag: languageInfo(settings.language).speech,
    voices,
    service,
    refreshService,
    transcript,
    reviewTranscript,
    confirmed,
    confirmMessage,
    recent,
    clearRecent: () => setRecent([]),
    expressions,
    addExpression,
    updateExpression,
    removeExpression,
    chatMode,
    changeChatMode,
    messages,
    replying,
    composer,
    setComposer,
    stageMessage,
    sendMessage,
    addPartnerMessage,
    speaking,
    say,
    hush,
    toast,
    notify,
    dismissToast: () => setToast(null),
    reveal,
    celebrate,
    endReveal,
  }), [
    screen, openScreen, settings, updateSettings, voices, service, refreshService, transcript, reviewTranscript, confirmed, confirmMessage, recent, expressions,
    addExpression, updateExpression, removeExpression, chatMode, changeChatMode, messages, replying, composer,
    stageMessage, sendMessage, addPartnerMessage, speaking, say, hush, toast, notify, reveal, celebrate, endReveal,
  ])

  return (
    <AppState.Provider value={value}>
      <LanguageContext.Provider value={settings.language}>{children}</LanguageContext.Provider>
    </AppState.Provider>
  )
}

export function useApp() {
  return useContext(AppState)
}
