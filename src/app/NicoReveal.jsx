import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Nico } from '../components/Nico.jsx'
import { useApp } from './state.jsx'

const DURATION = 1200

export function NicoReveal() {
  const { reveal, endReveal } = useApp()

  useEffect(() => {
    if (!reveal) return undefined
    const timer = window.setTimeout(endReveal, DURATION + 80)
    return () => window.clearTimeout(timer)
  }, [reveal, endReveal])

  if (!reveal) return null
  return createPortal(
    <div key={reveal} className="nico-reveal" data-nico-reveal="" aria-hidden="true">
      <div className="nico-reveal-figure">
        <Nico mood="success" size={140} still />
      </div>
    </div>,
    document.body,
  )
}
