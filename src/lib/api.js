const BASE = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/$/, '')

export class BackendError extends Error {
  constructor(message, code = 'UNAVAILABLE', status = 0) {
    super(message)
    this.code = code
    this.status = status
  }
}

async function request(path, { timeout = 20000, ...init } = {}) {
  const signal = init.signal ? AbortSignal.any?.([init.signal, AbortSignal.timeout(timeout)]) ?? init.signal : AbortSignal.timeout(timeout)
  let response
  try {
    response = await fetch(`${BASE}${path}`, { ...init, headers: { Accept: 'application/json', ...init.headers }, signal })
  } catch (error) {
    if (init.signal?.aborted) throw error
    if (error?.name === 'TimeoutError') throw new BackendError('The FoundationSpeech service took too long to answer.', 'TIMEOUT')
    throw new BackendError('The FoundationSpeech service could not be reached.', 'UNREACHABLE')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (body?.error) throw new BackendError(body.error.message, body.error.code, response.status)
    if (response.status >= 500) throw new BackendError('The FoundationSpeech service is not running right now.', 'UNREACHABLE', response.status)
    throw new BackendError(`The service answered with status ${response.status}.`, 'HTTP_ERROR', response.status)
  }
  return body
}

const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

export function fetchConfig() {
  return request('/api/config', { timeout: 4000 })
}

function extensionFor(type) {
  if (type.includes('ogg')) return 'ogg'
  if (type.includes('mp4') || type.includes('m4a')) return 'm4a'
  if (type.includes('wav')) return 'wav'
  return 'webm'
}

export function transcribe(blob, { language = 'auto', signal } = {}) {
  const form = new FormData()
  form.append('file', blob, `speech.${extensionFor(blob.type || '')}`)
  form.append('language', language)
  return request('/api/transcribe', { method: 'POST', body: form, signal, timeout: 180000 })
}

export function suggestIntent({ transcript, language, context, answers = [] }) {
  return request('/api/intent/suggest', {
    ...json({ transcript, language, context, answers: answers.map(({ questionId, optionId }) => ({ question_id: questionId, option_id: optionId })) }),
    timeout: 15000,
  })
}
