import { useEffect, useRef } from 'react'
import { motion } from 'motion/react'
import { useCalm } from '../../motion/preference.jsx'
import { ease } from '../../motion/system.js'
import { useTheme } from '../../theme/theme.jsx'

const BARS = 48
const LOW_HZ = 85
const HIGH_HZ = 5000
const NOISE_FLOOR = 0.2
const PEAK = 0.62
const IDLE = Array.from({ length: 48 }, (_, i) => 0.05 + 0.1 * Math.sin((Math.PI * i) / 47) ** 2)

function readColour(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value.split(/\s+/).join(', ')
}

function bandEdges(analyser) {
  const nyquist = analyser.context.sampleRate / 2
  const bins = analyser.frequencyBinCount
  return Array.from({ length: BARS + 1 }, (_, i) => {
    const hz = LOW_HZ * (HIGH_HZ / LOW_HZ) ** (i / BARS)
    return Math.min(bins - 1, Math.round((hz / nyquist) * bins))
  })
}

export function Waveform({ analyser, active }) {
  const calm = useCalm()
  const { theme } = useTheme()
  const canvasRef = useRef(null)
  const heights = useRef(Float32Array.from(IDLE))
  const frame = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    const accent = readColour('--accent')
    const accent2 = readColour('--accent-2')
    const warm = readColour('--warm')
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null
    const edges = analyser ? bandEdges(analyser) : null
    const attack = calm ? 0.2 : 0.5
    const release = calm ? 0.06 : 0.12

    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      canvas.width = canvas.clientWidth * ratio
      canvas.height = canvas.clientHeight * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      if (!frame.current) frame.current = requestAnimationFrame(draw)
    }

    function draw() {
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const levels = heights.current
      let settled = true

      if (data) analyser.getByteFrequencyData(data)
      for (let i = 0; i < BARS; i += 1) {
        let target = IDLE[i]
        if (data) {
          let sum = 0
          let count = 0
          for (let b = edges[i]; b <= Math.max(edges[i], edges[i + 1] - 1); b += 1) {
            sum += data[b]
            count += 1
          }
          const magnitude = sum / count / 255
          target = Math.max(IDLE[i], (magnitude - NOISE_FLOOR) / (1 - NOISE_FLOOR))
        }
        const step = target > levels[i] ? attack : release
        levels[i] += (target - levels[i]) * step
        if (Math.abs(levels[i] - target) > 0.002) settled = false
      }

      ctx.clearRect(0, 0, width, height)
      const gradient = ctx.createLinearGradient(0, 0, width, 0)
      gradient.addColorStop(0, `rgba(${accent2}, 0.8)`)
      gradient.addColorStop(0.5, `rgba(${accent}, 1)`)
      gradient.addColorStop(1, `rgba(${accent2}, 0.8)`)
      ctx.shadowColor = `rgba(${accent2}, ${active && !calm ? 0.3 : 0})`
      ctx.shadowBlur = 8

      const gap = width / BARS
      const barWidth = Math.max(2, gap * 0.52)
      const mid = height / 2
      for (let i = 0; i < BARS; i += 1) {
        const barHeight = Math.max(barWidth, levels[i] * (height - 6))
        const x = i * gap + (gap - barWidth) / 2
        ctx.fillStyle = levels[i] > PEAK ? `rgba(${warm}, 0.95)` : gradient
        if (ctx.roundRect) {
          ctx.beginPath()
          ctx.roundRect(x, mid - barHeight / 2, barWidth, barHeight, barWidth / 2)
          ctx.fill()
        } else {
          ctx.fillRect(x, mid - barHeight / 2, barWidth, barHeight)
        }
      }

      frame.current = data || !settled ? requestAnimationFrame(draw) : 0
    }

    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    return () => {
      cancelAnimationFrame(frame.current)
      frame.current = 0
      observer.disconnect()
    }
  }, [analyser, active, calm, theme])

  return (
    <motion.div
      className="relative w-full max-w-md"
      animate={{ opacity: active ? 1 : 0.55 }}
      transition={{ duration: 0.5, ease: ease.out }}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 inset-y-2 rounded-full bg-gradient-to-r from-accent/0 via-accent-2/25 to-accent/0 blur-2xl"
        animate={{ opacity: active && analyser && !calm ? 1 : 0 }}
        transition={{ duration: 0.6, ease: ease.out }}
      />
      <canvas
        ref={canvasRef}
        className="relative h-16 w-full"
        role="img"
        aria-label={active ? (analyser ? 'Live microphone sound level' : 'Listening without a sound level display') : 'Microphone is not listening'}
      />
    </motion.div>
  )
}
