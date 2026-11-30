export function Icon({ name, size = 28 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    'aria-hidden': true,
    className: 'icon',
  }
  const stroke = { stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (name) {
    case 'home':
      return <svg {...common}><path {...stroke} d="M8 22 L24 9 L40 22 V39 H30 V28 H18 V39 H8 Z" /></svg>
    case 'voice':
      return <svg {...common}><rect {...stroke} x="18" y="8" width="12" height="20" rx="6" /><path {...stroke} d="M12 22a12 12 0 0 0 24 0 M24 34 V41 M16 41 H32" /></svg>
    case 'bridge':
      return <svg {...common}><path {...stroke} d="M8 30c6-10 10-10 16 0s10 10 16 0" /><path {...stroke} d="M10 36c5-6 8-6 12 0s7 6 14 0" /></svg>
    case 'feelings':
      return <svg {...common}><path {...stroke} d="M24 40s-12-7.2-12-16a7 7 0 0 1 12-5 7 7 0 0 1 12 5c0 8.8-12 16-12 16z" /></svg>
    case 'pictures':
      return <svg {...common}><rect {...stroke} x="8" y="10" width="14" height="14" rx="3" /><rect {...stroke} x="26" y="10" width="14" height="14" rx="3" /><rect {...stroke} x="8" y="28" width="14" height="10" rx="3" /><rect {...stroke} x="26" y="28" width="14" height="10" rx="3" /></svg>
    case 'chat':
      return <svg {...common}><path {...stroke} d="M10 12 H38 V32 H22 L14 39 V32 H10 Z" /></svg>
    case 'library':
      return <svg {...common}><path {...stroke} d="M24 8l3.2 8.2L36 19l-8.8 2.6L24 30l-3.2-8.4L12 19l8.8-2.8z M12 36 H36" /></svg>
    case 'person':
      return <svg {...common}><circle {...stroke} cx="24" cy="15" r="6" /><path {...stroke} d="M10 38c2-8 8-11 14-11s12 3 14 11" /></svg>
    case 'arrow':
      return <svg {...common}><path {...stroke} d="M10 24 H34 M26 14 L38 24 L26 34" /></svg>
    case 'hand':
      return <svg {...common}><path {...stroke} d="M18 22 V12 M24 22 V10 M30 22 V13 M18 22 v8 a8 8 0 0 0 16 0 v-4" /></svg>
    case 'plus':
      return <svg {...common}><path {...stroke} d="M24 12 V36 M12 24 H36" /></svg>
    case 'check':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="12" /><path {...stroke} d="M17 24 l4 4 10-10" /></svg>
    case 'close':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="12" /><path {...stroke} d="M18 18 L30 30 M30 18 L18 30" /></svg>
    case 'drop':
      return <svg {...common}><path {...stroke} d="M24 8c6 8 12 14 12 22a12 12 0 0 1-24 0c0-8 6-14 12-22z" /></svg>
    case 'help':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="14" /><path {...stroke} d="M18 19a6 6 0 1 1 8 5c-2 1-2 2-2 4 M24 36 v1" /></svg>
    case 'bowl':
      return <svg {...common}><path {...stroke} d="M8 20 H40 C38 32 32 38 24 38 S10 32 8 20z M16 20 c1-6 4-8 8-8 s7 2 8 8" /></svg>
    case 'house':
      return <svg {...common}><path {...stroke} d="M8 22 L24 10 L40 22 V40 H8 Z M20 40 V28 H28 V40" /></svg>
    case 'heart':
      return <svg {...common}><path {...stroke} d="M24 38s-13-8-13-17a7.5 7.5 0 0 1 13-5 7.5 7.5 0 0 1 13 5c0 9-13 17-13 17z" /></svg>
    case 'hands':
      return <svg {...common}><path {...stroke} d="M16 28c0-8 2-16 8-16s8 8 8 16 M12 30h24 M18 34h12" /></svg>
    case 'smile':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="14" /><path {...stroke} d="M17 27c2 4 12 4 14 0 M18 20h.1 M30 20h.1" /></svg>
    case 'moon':
      return <svg {...common}><path {...stroke} d="M28 10a14 14 0 1 0 8 22 12 12 0 0 1-8-22z" /></svg>
    case 'cloud':
      return <svg {...common}><path {...stroke} d="M16 34h16a8 8 0 0 0 1-16 10 10 0 0 0-19-2A7 7 0 0 0 16 34z" /></svg>
    case 'lines':
      return <svg {...common}><path {...stroke} d="M10 18 H38 M12 24 H36 M14 30 H34" /></svg>
    case 'zap':
      return <svg {...common}><path {...stroke} d="M26 6 L14 26 H24 L20 42 L36 20 H26 Z" /></svg>
    case 'sprout':
      return <svg {...common}><path {...stroke} d="M24 40 V22 M24 26c-8-1-12-8-12-14 8 0 13 5 12 14z M24 24c8-2 14-8 14-14-8 1-13 6-14 14z" /></svg>
    case 'spark':
      return <svg {...common}><path {...stroke} d="M24 6 V42 M10 24 H38 M14 14 L34 34 M34 14 L14 34" /></svg>
    case 'star':
      return <svg {...common}><path {...stroke} d="M24 8l3.4 9h9.6l-7.8 5.6 3 9.2L24 26.8 16 31.8l3-9.2L11 17h9.6z" /></svg>
    case 'mic':
      return <svg {...common}><rect {...stroke} x="18" y="6" width="12" height="22" rx="6" /><path {...stroke} d="M12 22a12 12 0 0 0 24 0 M24 34 V42 M17 42 H31" /></svg>
    case 'speaker':
      return <svg {...common}><path {...stroke} d="M8 19 H15 L25 11 V37 L15 29 H8 Z" /><path {...stroke} d="M31 18a8 8 0 0 1 0 12 M35 13a14 14 0 0 1 0 22" /></svg>
    case 'stop':
      return <svg {...common}><rect {...stroke} x="14" y="14" width="20" height="20" rx="4" /></svg>
    case 'edit':
      return <svg {...common}><path {...stroke} d="M10 38 L12 30 L31 11 L37 17 L18 36 Z M27 15 L33 21" /></svg>
    case 'trash':
      return <svg {...common}><path {...stroke} d="M10 14 H38 M19 14 V9 H29 V14 M14 14 L16 40 H32 L34 14 M21 21 V33 M27 21 V33" /></svg>
    case 'refresh':
      return <svg {...common}><path {...stroke} d="M36 22a12 12 0 1 0-3 11 M36 11 V22 H25" /></svg>
    case 'send':
      return <svg {...common}><path {...stroke} d="M8 24 L40 9 L31 40 L23 27 Z M23 27 L40 9" /></svg>
    case 'text':
      return <svg {...common}><path {...stroke} d="M8 36 L17 12 L26 36 M11 28 H23 M29 36 L34 23 L39 36 M31 32 H37" /></svg>
    case 'calm':
      return <svg {...common}><path {...stroke} d="M8 20c5-4 9-4 16 0s11 4 16 0 M8 30c5-4 9-4 16 0s11 4 16 0" /></svg>
    case 'save':
      return <svg {...common}><path {...stroke} d="M14 8 H34 V40 L24 33 L14 40 Z" /></svg>
    case 'people':
      return <svg {...common}><circle {...stroke} cx="18" cy="17" r="5" /><circle {...stroke} cx="32" cy="19" r="4" /><path {...stroke} d="M8 37c1-7 5-10 10-10s9 3 10 10 M28 28c5-1 10 2 12 8" /></svg>
    case 'back':
      return <svg {...common}><path {...stroke} d="M38 24 H12 M22 14 L11 24 L22 34" /></svg>
    case 'pill':
      return <svg {...common}><rect {...stroke} x="9" y="18" width="30" height="13" rx="6.5" transform="rotate(-35 24 24)" /><path {...stroke} d="M20 18 L28 30" /></svg>
    case 'bed':
      return <svg {...common}><path {...stroke} d="M7 36 V14 M7 28 H41 V36 M41 28 V24a5 5 0 0 0-5-5 H22 V28 M15 24h.1" /></svg>
    case 'toilet':
      return <svg {...common}><path {...stroke} d="M14 8 H24 V22 M10 22 H38 C37 30 32 33 26 33 L28 40 H18 L20 33 C14 32 11 28 10 22Z" /></svg>
    case 'cold':
      return <svg {...common}><path {...stroke} d="M24 6 V42 M9 15 L39 33 M39 15 L9 33 M19 9 l5 4 5-4 M19 39 l5-4 5 4" /></svg>
    case 'walk':
      return <svg {...common}><circle {...stroke} cx="26" cy="9" r="3.5" /><path {...stroke} d="M24 16 L19 28 L25 32 L27 41 M22 21 L30 24 L35 21 M19 28 L14 40" /></svg>
    case 'phone':
      return <svg {...common}><rect {...stroke} x="15" y="6" width="18" height="36" rx="4" /><path {...stroke} d="M22 36 H26" /></svg>
    case 'tv':
      return <svg {...common}><rect {...stroke} x="7" y="12" width="34" height="22" rx="3" /><path {...stroke} d="M18 41 H30 M18 6 L24 12 L30 6" /></svg>
    case 'outside':
      return <svg {...common}><circle {...stroke} cx="33" cy="14" r="5" /><path {...stroke} d="M6 38 L18 22 L26 32 L31 26 L42 38 Z" /></svg>
    case 'doctor':
      return <svg {...common}><circle {...stroke} cx="24" cy="13" r="6" /><path {...stroke} d="M11 40c1-9 6-13 13-13s12 4 13 13 M24 31 V37 M21 34 H27" /></svg>
    case 'family':
      return <svg {...common}><circle {...stroke} cx="16" cy="13" r="5" /><circle {...stroke} cx="32" cy="13" r="5" /><circle {...stroke} cx="24" cy="26" r="3.5" /><path {...stroke} d="M7 38c1-7 4-11 9-11 M41 38c-1-7-4-11-9-11 M18 40c1-5 3-7 6-7s5 2 6 7" /></svg>
    case 'wait':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="15" /><path {...stroke} d="M24 15 V24 L30 28" /></svg>
    case 'fright':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="14" /><path {...stroke} d="M18 19h.1 M30 19h.1 M20 31a4 5 0 0 1 8 0 M13 12 l3 3 M35 12 l-3 3" /></svg>
    case 'excited':
      return <svg {...common}><circle {...stroke} cx="24" cy="24" r="14" /><path {...stroke} d="M16 26c2 6 14 6 16 0z M17 19l3-2 3 2 M25 19l3-2 3 2" /></svg>
    case 'cup':
      return <svg {...common}><path {...stroke} d="M10 18 H32 V28a9 9 0 0 1-9 9 H19a9 9 0 0 1-9-9z M32 21h3a4 4 0 0 1 0 8h-3 M16 8c-1 3 1 4 0 7 M22 8c-1 3 1 4 0 7" /></svg>
    case 'music':
      return <svg {...common}><path {...stroke} d="M18 34 V12 L36 8 V30" /><circle {...stroke} cx="14" cy="34" r="4" /><circle {...stroke} cx="32" cy="30" r="4" /></svg>
    case 'book':
      return <svg {...common}><path {...stroke} d="M24 14c-4-3-10-4-16-3v25c6-1 12 0 16 3 4-3 10-4 16-3V11c-6-1-12 0-16 3z M24 14v25" /></svg>
    case 'glasses':
      return <svg {...common}><circle {...stroke} cx="15" cy="27" r="6" /><circle {...stroke} cx="33" cy="27" r="6" /><path {...stroke} d="M21 27h6 M9 27 L7 17 M39 27 L41 17" /></svg>
    case 'blanket':
      return <svg {...common}><rect {...stroke} x="8" y="12" width="32" height="24" rx="4" /><path {...stroke} d="M8 20h32 M16 28h16" /></svg>
    case 'tree':
      return <svg {...common}><path {...stroke} d="M24 40 V28 M24 8c-7 0-12 5-12 11 0 5 5 9 12 9s12-4 12-9c0-6-5-11-12-11z" /></svg>
    case 'shop':
      return <svg {...common}><path {...stroke} d="M8 18 L11 9 H37 L40 18z M10 18v20h28V18 M20 38V28h8v10" /></svg>
    case 'hospital':
      return <svg {...common}><rect {...stroke} x="10" y="10" width="28" height="30" rx="3" /><path {...stroke} d="M24 16v10 M19 21h10 M20 40v-6h8v6" /></svg>
    case 'again':
      return <svg {...common}><path {...stroke} d="M10 20 H32a7 7 0 0 1 0 14 H22 M16 14 L10 20 L16 26" /></svg>
    default:
      return null
  }
}
