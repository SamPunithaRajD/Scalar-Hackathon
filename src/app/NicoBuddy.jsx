import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Nico } from '../components/Nico.jsx'
import { useT } from '../i18n/i18n.jsx'
import { useCalm } from '../motion/preference.jsx'
import { spring } from '../motion/system.js'
import { useApp } from './state.jsx'

export function NicoBuddy({ mood, size = 88, className = '' }) {
  const { t } = useT()
  const { say } = useApp()
  const calm = useCalm()
  const [greeting, setGreeting] = useState(0)
  const timer = useRef(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function greet() {
    window.clearTimeout(timer.current)
    setGreeting(Date.now())
    timer.current = window.setTimeout(() => setGreeting(0), 2400)
    say(t('nico.hello'), 'nico-hello')
  }

  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <motion.button
        type="button"
        onClick={greet}
        aria-label={t('nico.tap')}
        whileHover={calm ? undefined : { scale: 1.05, rotate: -3 }}
        whileTap={calm ? undefined : { scale: 0.9 }}
        animate={greeting && !calm ? { y: [0, -10, 0] } : { y: 0 }}
        transition={spring.snappy}
        className="rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Nico mood={greeting ? 'excited' : mood} size={size} still={calm} />
      </motion.button>
      <AnimatePresence>
        {greeting ? (
          <motion.span
            key={greeting}
            role="status"
            initial={calm ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.7 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={calm ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.9 }}
            transition={spring.snappy}
            className="pointer-events-none absolute -top-5 right-[58%] z-10 origin-bottom-right whitespace-nowrap rounded-2xl rounded-br-md bg-warm px-3 py-1.5 text-ui font-bold text-on-warm shadow-[0_10px_24px_-10px_rgb(var(--warm)/0.9)]"
          >
            {t('nico.hello')}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  )
}
