import { forwardRef } from 'react'
import { motion } from 'motion/react'
import { useCalm } from '../motion/preference.jsx'
import { press, spring } from '../motion/system.js'

const variants = {
  primary: 'bg-accent text-on-accent shadow-soft hover:bg-accent-strong',
  warm: 'bg-warm text-on-warm shadow-[0_18px_40px_-18px_rgb(var(--warm)/0.7)] hover:brightness-105',
  dark: 'bg-inverse text-on-inverse hover:bg-inverse/90',
  light: 'bg-white text-midnight hover:bg-ice',
  line: 'border-2 border-line bg-surface text-fg hover:border-accent',
  glass: 'glass text-fg hover:bg-surface',
  ghost: 'text-fg underline-offset-4 hover:underline',
  quiet: 'text-accent underline decoration-2 underline-offset-4 hover:decoration-accent/60',
  danger: 'border-2 border-danger/25 bg-surface text-danger hover:border-danger',
  'danger-solid': 'bg-danger text-on-accent hover:bg-danger/90',
}

const sizes = {
  md: 'min-h-[48px] px-5 text-ui',
  lg: 'min-h-[52px] px-6 text-ui',
  xl: 'min-h-[56px] px-7 text-ui',
  hero: 'min-h-[64px] px-8 text-[1.075rem]',
}

export const Button = forwardRef(function Button(
  { href, variant = 'primary', size = 'lg', className = '', children, disabled, ...props },
  ref,
) {
  const calm = useCalm()
  const base = 'inline-flex items-center justify-center gap-2.5 rounded-full font-semibold leading-tight transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50'
  const pad = variant === 'ghost' || variant === 'quiet' ? 'min-h-[48px] px-2' : sizes[size]
  const classes = `${base} ${pad} ${variants[variant]} ${className}`
  const gesture = calm || disabled ? {} : { whileTap: press, transition: spring.snappy }

  if (href) {
    return (
      <motion.a ref={ref} href={href} className={classes} {...gesture} {...props}>
        {children}
      </motion.a>
    )
  }
  return (
    <motion.button ref={ref} type="button" className={classes} disabled={disabled} {...gesture} {...props}>
      {children}
    </motion.button>
  )
})

export function Arrow({ direction = 'right', className = '' }) {
  const d = direction === 'down' ? 'M9 3v11M4 9l5 6 5-6' : 'M3 9h11M9 4l6 5-6 5'
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
