import { uid } from './id.js'
import { load, save } from './storage.js'

const KEY = 'foundation.expressions.v2'
export const MAX_LENGTH = 240

export const CATEGORIES = ['Frequently used', 'Names', 'Preferences', 'Family', 'Everyday needs', 'Personal statements']
export const DEFAULT_CATEGORY = CATEGORIES[0]

const LEGACY = { Everyday: 'Frequently used', Needs: 'Everyday needs', People: 'Family', Feelings: 'Personal statements' }

const STARTERS = {
  en: [
    ['I need a little more time.', 'Frequently used'],
    ['Could you say that again, more slowly?', 'Frequently used'],
    ['I would like some water, please.', 'Everyday needs'],
    ['I take my tea without sugar.', 'Preferences'],
    ['Thank you for waiting for me.', 'Personal statements'],
  ],
  ta: [
    ['எனக்கு இன்னும் கொஞ்சம் நேரம் வேண்டும்.', 'Frequently used'],
    ['கொஞ்சம் மெதுவாக மீண்டும் சொல்ல முடியுமா?', 'Frequently used'],
    ['எனக்குக் கொஞ்சம் தண்ணீர் வேண்டும்.', 'Everyday needs'],
    ['எனக்குச் சர்க்கரை இல்லாத டீ பிடிக்கும்.', 'Preferences'],
    ['எனக்காகக் காத்திருந்ததற்கு நன்றி.', 'Personal statements'],
  ],
}

function starter(language) {
  return (STARTERS[language] ?? STARTERS.en).map(([text, category]) => ({ text, category, id: uid(), createdAt: Date.now() }))
}

export function loadExpressions(language = 'en') {
  const stored = load(KEY, null)
  if (!Array.isArray(stored)) return starter(language)
  return stored
    .filter((item) => item && item.id && typeof item.text === 'string')
    .map((item) => ({ ...item, category: CATEGORIES.includes(item.category) ? item.category : LEGACY[item.category] || DEFAULT_CATEGORY }))
}

export function localiseStarters(list, language) {
  const target = STARTERS[language]
  if (!target) return list
  let changed = false
  const next = list.map((item) => {
    for (const phrases of Object.values(STARTERS)) {
      const index = phrases.findIndex(([text]) => text === item.text)
      if (index >= 0 && phrases !== target) {
        changed = true
        return { ...item, text: target[index][0] }
      }
    }
    return item
  })
  return changed ? next : list
}

export function saveExpressions(list) {
  save(KEY, list)
}

export function cleanExpression(text) {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH)
}
