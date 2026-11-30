import { createContext, useCallback, useContext } from 'react'
import { LANGUAGES, strings } from './strings.js'

export const LanguageContext = createContext('en')

export function translate(language, key, vars) {
  const template = strings[language]?.[key] ?? strings.en[key] ?? key
  return vars ? template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? vars[name] : match)) : template
}

export function useT() {
  const language = useContext(LanguageContext)
  const t = useCallback((key, vars) => translate(language, key, vars), [language])
  return { t, language }
}

export function languageInfo(code) {
  return LANGUAGES.find((item) => item.code === code) ?? LANGUAGES[1]
}

export function preferredLanguage() {
  return (navigator.language || '').toLowerCase().startsWith('ta') ? 'ta' : 'en'
}
