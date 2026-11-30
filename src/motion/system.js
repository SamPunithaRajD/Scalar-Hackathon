export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
  expressive: [0.16, 1, 0.3, 1],
}

export const duration = {
  fast: 0.18,
  base: 0.32,
  slow: 0.6,
  reveal: 0.9,
}

export const spring = {
  snappy: { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 },
  soft: { type: 'spring', stiffness: 260, damping: 28, mass: 0.85 },
  gentle: { type: 'spring', stiffness: 160, damping: 24, mass: 0.9 },
  pointer: { stiffness: 55, damping: 18, mass: 0.6 },
}

export const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: duration.reveal, ease: ease.expressive } },
}

export function stagger(gap = 0.1, delay = 0.05) {
  return { hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }
}

export const viewport = { once: true, margin: '-12% 0px' }

export const press = { scale: 0.97 }

export const screenSwap = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.expressive } },
  exit: { opacity: 0, y: -8, transition: { duration: duration.fast, ease: ease.out } },
}

export const stateSwap = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: duration.base, ease: ease.out } },
  exit: { opacity: 0, transition: { duration: duration.fast } },
}
