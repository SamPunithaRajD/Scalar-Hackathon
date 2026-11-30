import { useCallback, useEffect, useRef, useState } from 'react'
import { useMotionValue } from 'motion/react'
import { BackendError, transcribe } from '../../lib/api.js'
import { micErrorKey } from '../../lib/speech.js'

const MAX_SECONDS = 120

function pickMimeType() {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
  return options.find((type) => window.MediaRecorder?.isTypeSupported?.(type)) || ''
}

export function useVoiceCapture(language = 'auto') {
  const [phase, setPhase] = useState('idle')
  const [result, setResult] = useState({ text: '', engine: '' })
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [analyser, setAnalyser] = useState(null)
  const level = useMotionValue(0)

  const session = useRef(null)
  const phaseRef = useRef('idle')

  const move = useCallback((next) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  const release = useCallback(() => {
    const s = session.current
    if (!s) return
    cancelAnimationFrame(s.frame)
    clearInterval(s.timer)
    s.stream?.getTracks().forEach((track) => track.stop())
    s.audio?.close().catch(() => {})
    level.set(0)
    setAnalyser(null)
  }, [level])

  const fail = useCallback((key) => {
    release()
    setError(key)
    move('error')
  }, [move, release])

  const meter = useCallback((s) => {
    try {
      const audio = new AudioContext()
      const node = audio.createAnalyser()
      node.fftSize = 2048
      node.smoothingTimeConstant = 0.72
      audio.createMediaStreamSource(s.stream).connect(node)
      audio.resume?.().catch(() => {})
      const data = new Uint8Array(node.fftSize)
      s.audio = audio
      setAnalyser(node)
      const tick = () => {
        node.getByteTimeDomainData(data)
        let sum = 0
        for (let i = 0; i < data.length; i += 1) {
          const v = (data[i] - 128) / 128
          sum += v * v
        }
        level.set(Math.min(1, Math.sqrt(sum / data.length) * 5))
        s.frame = requestAnimationFrame(tick)
      }
      tick()
    } catch {}
  }, [level])

  const stop = useCallback(() => {
    const s = session.current
    if (!s || phaseRef.current !== 'recording') return
    move('processing')
    clearInterval(s.timer)
    if (s.recorder?.state === 'recording') s.recorder.stop()
  }, [move])

  const run = useCallback(async (s, requested) => {
    s.controller = new AbortController()
    try {
      const heard = await transcribe(s.blob, { language: requested, signal: s.controller.signal })
      if (session.current !== s) return
      const text = heard.text.replace(/\s+/g, ' ').trim()
      if (!text) {
        fail('mic.noWords')
        return
      }
      setResult({
        text,
        engine: heard.model,
        requested,
        language: heard.language,
        probability: heard.language_probability,
        suggested: heard.suggested_language,
        suggestedProbability: heard.suggested_language_probability,
      })
      move('transcript')
    } catch (err) {
      if (err?.name === 'AbortError' || session.current !== s) return
      fail(err instanceof BackendError ? `server.${err.code}` : 'mic.transcribeFailed')
    }
  }, [fail, move])

  const start = useCallback(async () => {
    if (['requesting', 'recording', 'processing'].includes(phaseRef.current)) return
    setError('')
    setElapsed(0)
    setResult({ text: '', engine: '' })

    const s = {}
    session.current = s
    move('requesting')

    try {
      s.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (err) {
      if (session.current === s) fail(micErrorKey(err?.name))
      return
    }
    if (session.current !== s) {
      s.stream.getTracks().forEach((track) => track.stop())
      return
    }
    meter(s)

    const mimeType = pickMimeType()
    const chunks = []
    s.recorder = new MediaRecorder(s.stream, mimeType ? { mimeType } : undefined)
    s.recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data)
    s.recorder.onstop = async () => {
      if (session.current !== s || s.cancelled) return
      release()
      s.blob = new Blob(chunks, { type: s.recorder.mimeType || 'audio/webm' })
      run(s, language)
    }
    s.recorder.start()

    const began = Date.now()
    s.timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - began) / 1000)
      setElapsed(seconds)
      if (seconds >= MAX_SECONDS) stop()
    }, 250)
    move('recording')
  }, [language, fail, meter, move, release, run, stop])

  const retranscribe = useCallback((requested) => {
    const s = session.current
    if (!s?.blob || phaseRef.current !== 'transcript') return
    move('processing')
    run(s, requested)
  }, [move, run])

  const reset = useCallback(() => {
    const s = session.current
    if (s) {
      s.cancelled = true
      s.controller?.abort()
      if (s.recorder?.state === 'recording') s.recorder.stop()
    }
    release()
    session.current = null
    setError('')
    move('idle')
  }, [move, release])

  const provide = useCallback((text, label) => {
    reset()
    setResult({ text, engine: label })
    move('transcript')
  }, [move, reset])

  useEffect(() => () => {
    const s = session.current
    if (!s) return
    s.cancelled = true
    s.controller?.abort()
    if (s.recorder?.state === 'recording') s.recorder.stop()
    cancelAnimationFrame(s.frame)
    clearInterval(s.timer)
    s.stream?.getTracks().forEach((track) => track.stop())
    s.audio?.close().catch(() => {})
  }, [])

  return { phase, result, error, elapsed, level, analyser, maxSeconds: MAX_SECONDS, start, stop, reset, provide, retranscribe }
}
