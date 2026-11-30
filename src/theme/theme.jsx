import { useCallback, useSyncExternalStore } from 'react'
import { motion } from 'motion/react'
import { useCalm } from '../motion/preference.jsx'
import { spring } from '../motion/system.js'

export const THEME_KEY = 'foundation.theme'
const listeners = new Set()

function current() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

let shiftTimer = 0

export function setTheme(theme, { animate = true } = {}) {
  const root = document.documentElement
  if (animate) {
    root.classList.add('theme-shift')
    window.clearTimeout(shiftTimer)
    shiftTimer = window.setTimeout(() => root.classList.remove('theme-shift'), 500)
  }
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#100C1D' : '#F7F5FC')
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {}
  listeners.forEach((listener) => listener())
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current)
  const calm = useCalm()
  const toggle = useCallback(() => setTheme(current() === 'dark' ? 'light' : 'dark', { animate: !calm }), [calm])
  return { theme, setTheme, toggle }
}

export function ThemeSwitch({ className = '', compact = false }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      onClick={toggle}
      className={`inline-flex min-h-[44px] items-center gap-3 rounded-full text-left ${className}`}
    >
      {!compact && <span className="flex-1">Dark mode</span>}
      <span className="relative flex h-8 w-[60px] items-center rounded-full bg-surface-2 ring-1 ring-line" aria-hidden="true">
        <motion.span
          className="absolute top-1 grid h-6 w-6 place-items-center rounded-full bg-accent text-on-accent shadow"
          animate={{ left: dark ? 31 : 3 }}
          transition={spring.snappy}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            {dark
              ? <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
              : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}
          </svg>
        </motion.span>
      </span>
    </button>
  )
}
