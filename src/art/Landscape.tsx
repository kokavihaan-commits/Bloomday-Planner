import { useId } from 'react'
import type { Phase } from '../lib/dates'

interface Palette { sky: [string, string, string]; far: string; mid: string; near: string; meadow: string; meadow2: string; lake: string; pine: string; cloud: string; ink: string; wall: string; roof: string; glass: string }
export const PALETTE: Record<Phase, Palette> = {
  dawn: { sky: ['#b7bfe0', '#f2cdbd', '#fdeacb'], far: '#b9b1cb', mid: '#98a5a6', near: '#84a07c', meadow: '#97b47d', meadow2: '#86a56e', lake: '#e8d3d2', pine: '#5f7f70', cloud: '#fff3ea', ink: '#2f2540', wall: '#fbeeda', roof: '#a9624e', glass: '#ffd98a' },
  day: { sky: ['#a5cde4', '#cde5ec', '#f6f0dc'], far: '#a3c1ca', mid: '#8bb093', near: '#79a36d', meadow: '#94bf78', meadow2: '#80ad66', lake: '#9ccadb', pine: '#4f7d62', cloud: '#ffffff', ink: '#1e3038', wall: '#fff6e4', roof: '#b9674c', glass: '#8fb6c4' },
  sunset: { sky: ['#54467c', '#c77b7b', '#fbcd8c'], far: '#8e6d92', mid: '#70667d', near: '#5d6c5b', meadow: '#6f8156', meadow2: '#5f7149', lake: '#eab08c', pine: '#3e5049', cloud: '#f6b9a2', ink: '#fff7ee', wall: '#f0cfb0', roof: '#7d4240', glass: '#ffdf8e' },
  night: { sky: ['#121a36', '#212e58', '#41507c'], far: '#2d3b65', mid: '#25355a', near: '#1f3344', meadow: '#2c4a3e', meadow2: '#243f36', lake: '#314878', pine: '#172a35', cloud: '#4c5b88', ink: '#f3f1fb', wall: '#6d6a86', roof: '#3a3150', glass: '#ffd77c' },
}

const Pine = ({ x, y, s, c }: { x: number; y: number; s: number; c: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={c}><rect x="-3" y="-12" width="6" height="14" /><path d="M0-92L20-52H11L27-28H15L32-6H-32L-15-28H-27L-11-52H-20z" /></g>
)
const Cloud = ({ y, s, d, delay, c }: { y: number; s: number; d: number; delay: number; c: string }) => (
  <g className="still" style={{ animation: `drift ${d}s linear ${delay}s infinite` }}>
    <g transform={`translate(500 ${y}) scale(${s})`} fill={c} opacity=".85"><ellipse cx="0" cy="0" rx="62" ry="17" /><circle cx="-20" cy="-12" r="19" /><circle cx="12" cy="-18" r="25" /><circle cx="36" cy="-6" r="16" /></g>
  </g>
)
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 397) % 1200, y: 12 + ((i * 131) % 210), r: 0.8 + ((i * 7) % 5) * 0.32 }))

/** The world of the app. Everything important sits near the middle so it survives being cropped on a phone. */
export const Landscape = ({ phase, className }: { phase: Phase; className?: string }) => {
  const c = PALETTE[phase]
  const id = useId()
  const night = phase === 'night'
  return (
    <svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.sky[0]} /><stop offset=".45" stopColor={c.sky[1]} /><stop offset=".75" stopColor={c.sky[2]} /></linearGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor={night ? '#dfe6ff' : '#fff3c4'} stopOpacity=".75" /><stop offset="1" stopColor={night ? '#dfe6ff' : '#fff3c4'} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.sky[2]} /><stop offset="1" stopColor={c.lake} /></linearGradient>
      </defs>
      <rect width="1200" height="460" fill={`url(#${id}s)`} />
      {night && STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" style={i % 4 ? undefined : { animation: `twinkle ${3 + (i % 5)}s ease-in-out infinite` }} />)}
      {night ? (
        <g><g transform="translate(20 62)"><circle cx="745" cy="92" r="90" fill={`url(#${id}g)`} /><path d="M757 56a38 38 0 1 0 26 62 32 32 0 1 1-26-62z" fill="#f7efd2" /></g></g>
      ) : (
        <g transform={phase === 'day' ? 'translate(765 136)' : phase === 'dawn' ? 'translate(700 216)' : 'translate(640 222)'}>
          <circle r={phase === 'day' ? 95 : 150} fill={`url(#${id}g)`} /><circle r="34" fill={phase === 'sunset' ? '#ffdc93' : '#fff1bd'} />
        </g>
      )}
      <Cloud y={74} s={0.95} d={150} delay={-52} c={c.cloud} /><Cloud y={128} s={0.62} d={190} delay={-120} c={c.cloud} /><Cloud y={44} s={0.72} d={230} delay={-12} c={c.cloud} />
      {!night && (
        <g className="still" style={{ animation: 'drift 80s linear -34s infinite' }} fill="none" stroke={c.ink} strokeWidth="2" strokeLinecap="round" opacity=".55">
          <path d="M540 108q7-8 13 0q7-8 13 0M578 90q6-7 11 0q6-7 11 0M604 116q5-6 10 0q5-6 10 0" />
        </g>
      )}
      <path d="M0 262C90 196 160 214 240 240c70-66 150-84 236-16 74-52 146-46 214 6 90-66 180-60 262 0 84-40 170-34 248 8v230H0z" fill={c.far} />
      <path d="M0 296c120-44 210-30 318-8 116-40 220-26 330 4 130-46 270-44 552-12v190H0z" fill={c.mid} />
      <g className="still anim-origin" style={{ animation: 'bob 9s ease-in-out infinite' }}>
        <g transform="translate(930 116)">
          <path d="M0-52c34 0 50 24 46 50C42 18 20 30 12 42h-24C-20 30-42 18-46-2-50-28-34-52 0-52z" fill="#d97c5e" />
          <path d="M0-52c14 0 22 24 20 50-2 20-10 32-14 44H-6c-4-12-12-24-14-44-2-26 6-50 20-50z" fill="#f3d9a4" />
          <path d="M0-52c5 0 8 24 7 50C6 18 3 30 2 42h-4C-3 30-6 18-7-2-8-28-5-52 0-52z" fill="#6f93a3" />
          <path d="M-11 42l5 18M11 42L6 60" stroke="#7d5a40" strokeWidth="1.5" /><rect x="-8" y="59" width="16" height="12" rx="3" fill="#8f6543" />
        </g>
      </g>
      {/* lake */}
      <path d="M150 330c160-26 520-34 760-6 60 8 70 24 20 34-220 40-560 42-740 14-60-10-90-32-40-42z" fill={`url(#${id}l)`} />
      <g stroke="#fff" strokeOpacity={night ? 0.18 : 0.5} strokeWidth="2" strokeLinecap="round"><path d="M430 338h44M600 350h60M500 364h30M330 352h36M700 336h38" /></g>
      <g className="still" style={{ animation: 'sail 26s ease-in-out infinite' }}>
        <g transform="translate(520 344)"><path d="M0-50v44H-26z" fill="#fff7e6" /><path d="M4-42v36h22z" fill="#e8b48c" /><path d="M-24-2h50c-3 9-9 12-16 12h-20c-7 0-12-4-14-12z" fill="#8a5a3c" /><path d="M2-52V0" stroke="#6b4631" strokeWidth="2" /></g>
      </g>
      {[[96, 330, 0.8], [140, 340, 1], [186, 336, 0.7], [246, 342, 0.55], [964, 330, 0.95], [1010, 338, 1.2], [1064, 332, 0.85], [1118, 344, 1.05]].map(([x, y, s]) => <Pine key={x} x={x!} y={y!} s={s!} c={c.pine} />)}
      <path d="M470 392c130-62 380-90 730-62v130H470z" fill={c.near} />
      <Pine x={664} y={356} s={0.6} c={c.pine} /><Pine x={826} y={340} s={0.8} c={c.pine} />
      {/* cottage */}
      <g transform="translate(700 290)">
        {[0, 1.6, 3.2].map(d => <circle key={d} className="still" cx="66" cy="-26" r="7" fill={c.cloud} opacity="0" style={{ animation: `smoke 5s ease-out ${d}s infinite`, transformBox: 'fill-box' }} />)}
        <rect x="60" y="-20" width="12" height="26" fill={c.roof} /><rect x="6" y="20" width="78" height="42" rx="2" fill={c.wall} /><path d="M-4 24L22-12H70L94 24z" fill={c.roof} />
        <rect x="38" y="36" width="15" height="26" rx="7" fill="#7b5138" /><rect x="15" y="32" width="15" height="14" rx="2" fill={c.glass} /><rect x="62" y="32" width="15" height="14" rx="2" fill={c.glass} />
      </g>
      <path d="M0 372c180-34 330-24 520-6s420 22 680-14v108H0z" fill={c.meadow} />
      <path d="M0 414c220-26 420 10 620 2s380-26 580-10v54H0z" fill={c.meadow2} />
      <g stroke={c.near} strokeWidth="2" strokeLinecap="round" opacity=".8">{Array.from({ length: 38 }, (_, i) => <path key={i} d={`M${20 + i * 32} ${400 + ((i * 17) % 42)}l-3-9m3 9l4-8`} />)}</g>
    </svg>
  )
}
