import { motion } from 'motion/react'
import { useCalm } from '../motion/preference.jsx'
import { fadeUp, stagger, viewport } from '../motion/system.js'

export function RevealGroup({ as = 'div', className, gap = 0.1, children }) {
  const calm = useCalm()
  const Tag = motion[as]
  if (calm) return <Tag className={className}>{children}</Tag>
  return (
    <Tag className={className} initial="hidden" whileInView="show" viewport={viewport} variants={stagger(gap)}>
      {children}
    </Tag>
  )
}

export function RevealItem({ as = 'div', className, variants = fadeUp, children }) {
  const Tag = motion[as]
  return (
    <Tag className={className} variants={variants}>
      {children}
    </Tag>
  )
}
