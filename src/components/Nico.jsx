import { useId } from 'react'

const INK = '#211A35'
const LAVENDER = '#BCA7FA'
const VIOLET = '#8659E8'
const DEEP = '#100C1D'
const WARM = '#FF925C'
const WHITE = '#F7F5FC'

const MOODS = {
  happy: { eyes: 'open', mouth: 'open', arm: 'down', brows: 'soft' },
  greeting: { eyes: 'happy', mouth: 'open', arm: 'wave', prop: 'motion', brows: 'raised' },
  calm: { eyes: 'calm', mouth: 'gentle', arm: 'down', brows: 'soft' },
  listening: { eyes: 'calm', mouth: 'smile', arm: 'down', prop: 'waves', brows: 'soft', tilt: -4 },
  thinking: { eyes: 'up', mouth: 'small', arm: 'chin', prop: 'question', brows: 'curious', tilt: 5 },
  processing: { eyes: 'side', mouth: 'gentle', arm: 'hold', prop: 'soundcard', brows: 'soft' },
  choices: { eyes: 'open', mouth: 'smile', arm: 'hold', prop: 'list', brows: 'raised' },
  confirming: { eyes: 'happy', mouth: 'smile', arm: 'down', prop: 'check', brows: 'soft' },
  success: { eyes: 'happy', mouth: 'open', arm: 'down', prop: 'sparkle', brows: 'raised' },
  encouraging: { eyes: 'calm', mouth: 'smile', arm: 'down', prop: 'heart', brows: 'soft' },
  goodbye: { eyes: 'happy', mouth: 'smile', arm: 'wave', prop: 'motion', brows: 'soft' },
  puzzled: { eyes: 'look', mouth: 'wavy', arm: 'chin', prop: 'dots', brows: 'curious', tilt: -7 },
  sorry: { eyes: 'down', mouth: 'flat', arm: 'down', prop: 'drop', brows: 'worried', tilt: 4 },
  excited: { eyes: 'sparkle', mouth: 'open', arm: 'wave', prop: 'sparkle', brows: 'raised', blush: true },
  shy: { eyes: 'happy', mouth: 'gentle', arm: 'down', prop: 'heart', brows: 'soft', blush: true, tilt: -5 },
}

const SIDE_PROPS = new Set(['soundcard', 'list', 'check', 'heart', 'question', 'motion', 'dots'])

const BROWS = {
  soft: ['M85 77 q7 -3 14 0', 'M121 77 q7 -3 14 0'],
  raised: ['M85 73 q7 -5 14 -1', 'M121 72 q7 -4 14 1'],
  curious: ['M85 78 q7 -2 14 0', 'M121 71 q7 -5 14 -1'],
  worried: ['M85 79 q8 -3 14 -7', 'M121 72 q6 -1 14 7'],
}

function Brows({ kind }) {
  const paths = BROWS[kind]
  if (!paths) return null
  return (
    <g fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" opacity="0.8">
      {paths.map((d) => <path key={d} d={d} />)}
    </g>
  )
}

function Eyes({ kind }) {
  if (kind === 'happy') {
    return (
      <g fill="none" stroke={INK} strokeWidth="4.6" strokeLinecap="round">
        <path d="M84 95 q8 -11 16 0" />
        <path d="M120 95 q8 -11 16 0" />
      </g>
    )
  }
  if (kind === 'calm') {
    return (
      <g fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round">
        <path d="M84 91 q8 7 16 0" />
        <path d="M120 91 q8 7 16 0" />
      </g>
    )
  }
  const shift = { up: [2, -3], side: [3, 0], look: [-2, -3], down: [0, 3] }[kind] ?? [0, 0]
  const big = kind === 'sparkle'
  return (
    <g>
      {[92, 128].map((cx) => (
        <g key={cx} transform={`translate(${shift[0]} ${shift[1]})`}>
          <g className="nico-blink">
            <ellipse cx={cx} cy="91" rx={big ? 9 : 8} ry={big ? 11.5 : kind === 'down' ? 8.5 : 10.5} fill={INK} />
            {big ? (
              <path d={`M${cx + 2.5} 82.5 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 z`} fill={WHITE} />
            ) : (
              <circle cx={cx + 2.6} cy="86.5" r="2.8" fill={WHITE} />
            )}
            <circle cx={cx - 2.4} cy="95" r="1.2" fill={WHITE} opacity="0.7" />
          </g>
        </g>
      ))}
    </g>
  )
}

function Mouth({ kind }) {
  if (kind === 'open') {
    return (
      <g>
        <path d="M100 108 q10 15 20 0 z" fill={INK} />
        <ellipse cx="110" cy="114.5" rx="5" ry="2.6" fill={WARM} opacity="0.85" />
      </g>
    )
  }
  if (kind === 'small') return <ellipse cx="113" cy="113" rx="3.6" ry="3.2" fill={INK} />
  if (kind === 'wavy') return <path d="M101 113 q4.5 -4 9 0 t9 0" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
  if (kind === 'flat') return <path d="M104 113 q6 -3.5 12 0" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
  const d = kind === 'gentle' ? 'M104 110 q6 5 12 0' : 'M102 109 q8 8 16 0'
  return <path d={d} fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
}

function RightArm({ kind, skin }) {
  const common = { stroke: skin, strokeWidth: 15, strokeLinecap: 'round', fill: 'none' }
  if (kind === 'wave') {
    return (
      <g className="nico-wave" style={{ transformOrigin: '146px 160px', transformBox: 'view-box' }}>
        <path d="M146 160 Q160 146 168 126" {...common} />
      </g>
    )
  }
  if (kind === 'chin') return <path d="M144 162 Q140 140 128 134" {...common} />
  if (kind === 'hold') return <path d="M146 162 Q160 160 170 152" {...common} />
  return <path d="M144 160 Q152 172 154 186" {...common} />
}

function Prop({ kind, glow }) {
  if (kind === 'waves') {
    return (
      <g className="nico-pulse" fill="none" stroke={LAVENDER} strokeWidth="3.2" strokeLinecap="round">
        <path d="M30 82 q-7 14 0 28" />
        <path d="M20 74 q-11 22 0 44" opacity="0.6" />
        <path d="M190 82 q7 14 0 28" />
        <path d="M200 74 q11 22 0 44" opacity="0.6" />
      </g>
    )
  }
  if (kind === 'question') {
    return (
      <text x="176" y="58" fontSize="34" fontWeight="700" fill={WARM} fontFamily="system-ui, sans-serif" filter={glow}>?</text>
    )
  }
  if (kind === 'soundcard') {
    return (
      <g>
        <rect x="170" y="124" width="58" height="42" rx="10" fill={VIOLET} fillOpacity="0.28" stroke={LAVENDER} strokeOpacity="0.8" strokeWidth="1.6" />
        <g stroke={WHITE} strokeWidth="2.6" strokeLinecap="round" className="nico-pulse">
          {[[180, 6], [187, 12], [194, 18], [201, 10], [208, 15], [215, 7]].map(([x, h]) => (
            <line key={x} x1={x} x2={x} y1={145 - h / 2} y2={145 + h / 2} />
          ))}
        </g>
      </g>
    )
  }
  if (kind === 'list') {
    return (
      <g>
        <rect x="170" y="116" width="54" height="58" rx="11" fill={VIOLET} fillOpacity="0.3" stroke={LAVENDER} strokeOpacity="0.8" strokeWidth="1.6" />
        {[131, 145, 159].map((y) => (
          <g key={y}>
            <circle cx="181" cy={y} r="3.2" fill={WHITE} />
            <line x1="189" x2="214" y1={y} y2={y} stroke={WHITE} strokeWidth="3.2" strokeLinecap="round" opacity="0.9" />
          </g>
        ))}
      </g>
    )
  }
  if (kind === 'check') {
    return (
      <g>
        <path d="M178 34 h40 a12 12 0 0 1 12 12 v18 a12 12 0 0 1 -12 12 h-24 l-10 9 v-9 h-6 a12 12 0 0 1 -12 -12 v-18 a12 12 0 0 1 12 -12 z" fill={VIOLET} fillOpacity="0.35" stroke={LAVENDER} strokeOpacity="0.85" strokeWidth="1.6" />
        <path d="M188 55 l7 7 l14 -15" fill="none" stroke={WARM} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    )
  }
  if (kind === 'heart') {
    return (
      <path d="M190 172 c-14 -10 -20 -16 -20 -24 a9 9 0 0 1 20 -4 a9 9 0 0 1 20 4 c0 8 -6 14 -20 24 z" fill={WARM} filter={glow} />
    )
  }
  if (kind === 'sparkle') {
    return (
      <g fill={WARM} className="nico-pulse">
        <path d="M142 22 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 z" />
        <path d="M76 30 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8 z" opacity="0.8" />
      </g>
    )
  }
  if (kind === 'dots') {
    return (
      <g>
        <circle cx="166" cy="74" r="3.2" fill={LAVENDER} opacity="0.7" />
        <circle cx="174" cy="62" r="4.6" fill={LAVENDER} opacity="0.8" />
        <rect x="178" y="26" width="52" height="30" rx="15" fill={VIOLET} fillOpacity="0.35" stroke={LAVENDER} strokeOpacity="0.85" strokeWidth="1.6" />
        <g fill={WHITE} className="nico-pulse">
          <circle cx="193" cy="41" r="3.2" />
          <circle cx="204" cy="41" r="3.2" />
          <circle cx="215" cy="41" r="3.2" />
        </g>
      </g>
    )
  }
  if (kind === 'drop') {
    return (
      <path d="M160 58 c5 8 8 12 8 16 a8 8 0 0 1 -16 0 c0 -4 3 -8 8 -16 z" fill="#CFE3FF" stroke="#9DB8F2" strokeWidth="1.2" opacity="0.95" />
    )
  }
  if (kind === 'motion') {
    return (
      <g stroke={WARM} strokeWidth="3.4" strokeLinecap="round" className="nico-pulse">
        <line x1="180" y1="112" x2="188" y2="104" />
        <line x1="184" y1="124" x2="195" y2="121" />
        <line x1="176" y1="102" x2="178" y2="92" />
      </g>
    )
  }
  return null
}

export function Nico({ mood = 'happy', size = 96, still = false, title, className = '' }) {
  const look = MOODS[mood] ?? MOODS.happy
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const url = (name) => `url(#${name}-${id})`
  const wide = SIDE_PROPS.has(look.prop)
  const viewBox = wide ? '10 0 230 228' : look.prop === 'waves' ? '0 0 220 228' : '20 0 180 228'
  const [, , vw, vh] = viewBox.split(' ').map(Number)

  return (
    <svg
      viewBox={viewBox}
      width={(size * vw) / vh}
      height={size}
      className={`nico ${still ? 'nico-still' : ''} ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D2C2FF" />
          <stop offset="0.55" stopColor={LAVENDER} />
          <stop offset="1" stopColor={VIOLET} />
        </linearGradient>
        <linearGradient id={`face-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EFE8FF" />
          <stop offset="1" stopColor="#D6C8FD" />
        </linearGradient>
        <linearGradient id={`scarf-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B3AA8" />
          <stop offset="1" stopColor="#3B2472" />
        </linearGradient>
        <radialGradient id={`orb-${id}`} cx="0.38" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#FFE3CF" />
          <stop offset="0.45" stopColor={WARM} />
          <stop offset="1" stopColor="#E8692E" />
        </radialGradient>
        <radialGradient id={`shine-${id}`} cx="0.32" cy="0.22" r="0.6">
          <stop offset="0" stopColor={WHITE} stopOpacity="0.55" />
          <stop offset="1" stopColor={WHITE} stopOpacity="0" />
        </radialGradient>
        <filter id={`glow-${id}`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="110" cy="220" rx="44" ry="5" fill={DEEP} opacity="0.18" />

      <g className="nico-float">
        <g transform={look.tilt ? `rotate(${look.tilt} 110 140)` : undefined}>
        <ellipse cx="95" cy="209" rx="13" ry="8" fill={VIOLET} />
        <ellipse cx="125" cy="209" rx="13" ry="8" fill={VIOLET} />

        <path d="M76 160 Q70 174 66 186" stroke="#B29BF6" strokeWidth="15" strokeLinecap="round" fill="none" />
        <ellipse cx="110" cy="176" rx="40" ry="35" fill={url('body')} />
        <ellipse cx="110" cy="176" rx="40" ry="35" fill={url('shine')} />
        <path d="M96 183 q4 -8 8 0 t8 0 t8 0" fill="none" stroke={WHITE} strokeWidth="3.2" strokeLinecap="round" filter={url('glow')} opacity="0.95" />

        <RightArm kind={look.arm} skin="#B29BF6" />

        <rect x="70" y="137" width="80" height="17" rx="8.5" fill={url('scarf')} />
        <path d="M126 148 q6 12 2 26 l-11 -2 q3 -12 -2 -22 z" fill={url('scarf')} />

        <path d="M110 40 Q107 28 112 18" fill="none" stroke="#9C80F0" strokeWidth="4" strokeLinecap="round" />
        <circle className="nico-glow" cx="112" cy="14" r="8.5" fill={url('orb')} filter={url('glow')} />

        <rect x="50" y="38" width="120" height="104" rx="52" fill={url('body')} />
        <rect x="50" y="38" width="120" height="104" rx="52" fill={url('shine')} />

        {[50, 170].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="96" r="13" fill={VIOLET} />
            <circle cx={cx} cy="96" r="10" fill="none" stroke={WARM} strokeWidth="4" filter={url('glow')} />
            <circle cx={cx} cy="96" r="4.5" fill="#C9B8FC" />
          </g>
        ))}

        <rect x="66" y="58" width="88" height="68" rx="34" fill={url('face')} />
        <ellipse cx="80" cy="106" rx="6.5" ry="3.6" fill={WARM} opacity={look.blush ? 0.6 : 0.3} />
        <ellipse cx="140" cy="106" rx="6.5" ry="3.6" fill={WARM} opacity={look.blush ? 0.6 : 0.3} />
        <Brows kind={look.brows} />
        <Eyes kind={look.eyes} />
        <Mouth kind={look.mouth} />
        </g>
      </g>

      <Prop kind={look.prop} glow={url('glow')} />
    </svg>
  )
}
