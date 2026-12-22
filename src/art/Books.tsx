import type { Book } from '../data/types'

const COLORS: [string, string, string][] = [
  ['#8c4a3a', '#e7c39a', '#fff3e0'], ['#4e6b5a', '#c9d7b4', '#f7f3e2'], ['#44597c', '#a9c0dc', '#fdf6e6'], ['#a4703c', '#f0d39a', '#fff8e8'], ['#6d4a6b', '#d9b7d0', '#fbeff4'],
  ['#37505b', '#e0a77e', '#fbf1e2'], ['#84414f', '#ecb7b0', '#fff1ea'], ['#5a5f3a', '#dccf8b', '#faf6e2'],
]
export const bookColors = (seed: number): [string, string, string] => COLORS[seed % COLORS.length]!

const Pattern = ({ seed, w, h }: { seed: number; w: number; h: number }) => {
  const [, b, c] = bookColors(seed)
  switch (seed % 5) {
    case 0: return <g><circle cx={w * 0.68} cy={h * 0.56} r={w * 0.17} fill={c} /><path d={`M0 ${h * 0.8}q${w * 0.3} -${h * 0.18} ${w * 0.55} 0t${w * 0.45} -${h * 0.04}V${h}H0z`} fill={b} /></g>
    case 1: return <g fill={b}>{Array.from({ length: 18 }, (_, i) => <circle key={i} cx={w * (0.14 + (i % 6) * 0.145)} cy={h * (0.58 + Math.floor(i / 6) * 0.13)} r={w * 0.028} />)}</g>
    case 2: return <g stroke={b} strokeWidth="3" fill="none">{[0.56, 0.65, 0.74, 0.83].map(y => <path key={y} d={`M0 ${h * y}q${w * 0.125} -9 ${w * 0.25} 0t${w * 0.25} 0t${w * 0.25} 0t${w * 0.25} 0`} />)}</g>
    case 3: return <g><path d={`M${w / 2} ${h * 0.92}V${h * 0.54}`} stroke={b} strokeWidth="3" />{[0.62, 0.71, 0.8].map(y => <path key={y} d={`M${w / 2} ${h * y}q-${w * 0.24} 0 -${w * 0.26} -${h * 0.1}q${w * 0.24} 0 ${w * 0.26} ${h * 0.1}q${w * 0.24} 0 ${w * 0.26} -${h * 0.1}q-${w * 0.24} 0 -${w * 0.26} ${h * 0.1}`} fill={b} />)}</g>
    default: return <g fill={b}><path d={`M0 ${h * 0.92}L${w * 0.32} ${h * 0.58}L${w * 0.56} ${h * 0.92}z`} /><path d={`M${w * 0.4} ${h * 0.92}L${w * 0.72} ${h * 0.52}L${w} ${h * 0.92}z`} opacity=".7" /></g>
  }
}
const wrap = (s: string, max: number): string[] => {
  const lines: string[] = []
  for (const word of s.split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word.length > max ? `${word.slice(0, max - 1)}…` : word)
  }
  return lines.length > 3 ? [...lines.slice(0, 2), `${lines[2]!.slice(0, max - 1)}…`] : lines
}

/** Front cover with a red ribbon hanging as far down as you have read. */
export const Cover = ({ book, width = 104 }: { book: Book; width?: number }) => {
  const [a, , c] = bookColors(book.seed)
  const ratio = book.pages ? book.page / book.pages : 0
  return (
    <svg viewBox="0 0 104 158" width={width} className="shrink-0 drop-shadow-md" aria-hidden>
      <rect x="4" y="3" width="98" height="150" rx="3" fill="#f3e9d6" /><rect width="100" height="150" rx="4" fill={a} /><Pattern seed={book.seed} w={100} h={150} />
      <rect width="8" height="150" rx="3" fill="#000" opacity=".16" />
      <g fill={c} fontFamily="'Instrument Serif', serif" fontSize="17">{wrap(book.title, 10).map((l, i) => <text key={i} x="15" y={25 + i * 17}>{l}</text>)}</g>
      <path d={`M80 -1h11v${18 + ratio * 128}l-5.5 -6l-5.5 6z`} fill="#c0392b" />
    </svg>
  )
}
export const spineSize = (b: Book): { w: number; h: number } => ({ w: Math.round(Math.min(46, 24 + b.pages / 26)), h: 112 + (b.seed % 5) * 9 })
export const Spine = ({ book }: { book: Book }) => {
  const [a, b, c] = bookColors(book.seed)
  const { w, h } = spineSize(book)
  const k = book.seed % 4
  const size = Math.max(9, Math.min(14.5, (h - 36) / (book.title.length * 0.42)))
  const max = Math.floor((h - 36) / (size * 0.42))
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className="block" aria-hidden>
      <rect width={w} height={h} rx="3" fill={a} /><rect width="4" height={h} rx="2" fill="#fff" opacity=".18" /><rect x={w - 4} width="4" height={h} fill="#000" opacity=".16" />
      {k === 0 && <><rect y="9" width={w} height="4" fill={b} /><rect y={h - 14} width={w} height="4" fill={b} /></>}
      {k === 1 && <><rect y="8" width={w} height="9" fill={b} /><circle cx={w / 2} cy={h - 12} r="4.5" fill={b} /></>}
      {k === 2 && <>{[7, 11, h - 16, h - 12].map(y => <rect key={y} y={y} width={w} height="1.8" fill={b} />)}</>}
      {k === 3 && <path d={`M${w / 2} 6l5 6-5 6-5-6zM${w / 2} ${h - 20}l5 6-5 6-5-6z`} fill={b} />}
      <text transform={`translate(${w / 2 + 4.6} ${h / 2}) rotate(-90)`} textAnchor="middle" fill={c} fontFamily="'Instrument Serif', serif" fontSize={size}>{book.title.length > max ? `${book.title.slice(0, max - 1)}…` : book.title}</text>
    </svg>
  )
}
export const Plank = () => <div aria-hidden className="h-4 rounded-[4px] shadow-[0_8px_12px_-6px_rgb(50_25_10/.5)]" style={{ background: 'linear-gradient(#a8754c,#8a5a3c 60%,#6f452c)' }} />
export const Cat = () => (
  <svg viewBox="0 0 120 62" width="112" aria-hidden>
    <g className="still anim-origin" style={{ animation: 'purr 4s ease-in-out infinite' }}><path d="M12 60C6 34 28 18 58 20c32 0 52 18 48 40z" fill="#d98f56" /><path d="M46 21q4 8 2 15M62 20q3 8 1 16M78 24q2 7-1 14" stroke="#b56d38" strokeWidth="4" strokeLinecap="round" fill="none" /></g>
    <path d="M12 34l5-14 10 7h12l9-7 4 15c3 14-7 24-20 24S9 47 12 34z" fill="#e39d63" /><path d="M20 41q4 4 8 0M36 41q4 4 8 0" stroke="#5a3420" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M30 46h4l-2 2.4z" fill="#a5533a" />
    <path d="M104 54c10 0 12 8 0 8H52" stroke="#d08449" strokeWidth="8" fill="none" strokeLinecap="round" />
  </svg>
)
export const Plant = () => (
  <svg viewBox="0 0 70 110" width="62" aria-hidden><g className="still anim-origin" style={{ animation: 'sway 7s ease-in-out infinite' }} fill="#6f9660"><path d="M35 76C14 66 6 44 12 24c16 8 24 28 23 52z" /><path d="M35 76c18-8 30-28 24-50-16 6-26 26-24 50z" fill="#83ab70" /><path d="M35 76C26 52 26 26 36 6c10 20 9 46-1 70z" fill="#5c8350" /></g><path d="M16 74h38l-5 34H21z" fill="#c07a55" /><path d="M13 72h44v8H13z" fill="#cf8b64" /></svg>
)
export const Candle = () => (
  <svg viewBox="0 0 40 90" width="34" aria-hidden><circle cx="20" cy="22" r="19" fill="#ffd985" opacity=".35" /><path className="still anim-origin" style={{ animation: 'flicker 1.9s ease-in-out infinite' }} d="M20 8c7 8 8 13 5 19-2 4-8 4-10 0-3-6-1-11 5-19z" fill="#f3a93c" /><path d="M20 30v6" stroke="#4b3524" strokeWidth="2" /><rect x="10" y="35" width="20" height="44" rx="3" fill="#fbf0d8" /><path d="M10 44q5 7 5 0v-6h-5z" fill="#fff" /><path d="M4 78h32q-2 10-16 10T4 78z" fill="#9a6a48" /></svg>
)
