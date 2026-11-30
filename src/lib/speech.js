const SPEECH_TAGS = { ta: 'ta-IN', en: 'en-IN' }
const TAMIL = /[஀-௿]/

export function recordingSupported() {
  return Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
}

const micErrors = {
  NotAllowedError: 'mic.blocked',
  SecurityError: 'mic.blocked',
  NotFoundError: 'mic.missing',
  NotReadableError: 'mic.missing',
}

export function micErrorKey(code) {
  return micErrors[code] || 'mic.stopped'
}

export function scriptLanguage(text) {
  return TAMIL.test(text || '') ? 'ta' : 'en'
}

export function voiceFor(language) {
  const voices = window.speechSynthesis?.getVoices?.() || []
  const tag = SPEECH_TAGS[language]
  const matches = voices.filter((voice) => voice.localService && voice.lang?.toLowerCase().replace('_', '-').startsWith(language))
  return matches.find((voice) => voice.lang?.replace('_', '-') === tag) || matches[0] || null
}

export function voiceSupport() {
  return { ta: Boolean(voiceFor('ta')), en: Boolean(voiceFor('en')) }
}

export function watchVoices(onChange) {
  const synth = window.speechSynthesis
  if (!synth) return () => {}
  const update = () => onChange(voiceSupport())
  update()
  synth.addEventListener?.('voiceschanged', update)
  return () => synth.removeEventListener?.('voiceschanged', update)
}

export class SpeechError extends Error {
  constructor(key, language) {
    super(key)
    this.key = key
    this.language = language
  }
}

const START_TIMEOUT = 5000

export function speak(text, { rate = 0.9, onStart } = {}) {
  return new Promise((resolve, reject) => {
    const clean = text?.trim()
    if (!clean) {
      resolve()
      return
    }
    if (!window.speechSynthesis) {
      reject(new SpeechError('speak.unsupported'))
      return
    }
    const language = scriptLanguage(clean)
    const voice = voiceFor(language)
    if (!voice) {
      reject(new SpeechError('speak.noVoice', language))
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(clean)
    utterance.rate = rate
    utterance.voice = voice
    utterance.lang = voice.lang
    let started = false
    const silent = window.setTimeout(() => {
      if (started) return
      window.speechSynthesis.cancel()
      reject(new SpeechError('speak.failed', language))
    }, START_TIMEOUT)
    utterance.onstart = () => {
      started = true
      window.clearTimeout(silent)
      onStart?.()
    }
    utterance.onend = () => {
      window.clearTimeout(silent)
      resolve(started)
    }
    utterance.onerror = (event) => {
      window.clearTimeout(silent)
      if (event.error === 'interrupted' || event.error === 'canceled') resolve(started)
      else reject(new SpeechError('speak.failed', language))
    }
    window.speechSynthesis.speak(utterance)
  })
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel()
}
