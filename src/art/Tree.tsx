const CANOPY: [number, number, number][] = [
  [120, 96, 30], [98, 108, 24], [142, 108, 25], [120, 74, 26], [82, 92, 23], [158, 90, 24], [104, 60, 22], [138, 58, 23], [66, 110, 19], [174, 110, 20], [120, 42, 21], [84, 70, 20], [156, 68, 20],
]
const Small = ({ x, s }: { x: number; s: number }) => (
  <g transform={`translate(${x} 186) scale(${s})`}><path d="M-4 0l2-34h5l2 34z" fill="#7d5a40" /><circle cy="-46" r="21" fill="#7da06c" /><circle cx="-14" cy="-36" r="14" fill="#6c9160" /><circle cx="14" cy="-35" r="15" fill="#8db37b" /></g>
)
/** A new shape at every level up to twelve: seed, sprout, sapling, tree, blossom, fruit, grove. */
export const Tree = ({ level }: { level: number }) => {
  const s = Math.min(12, level)
  const n = s < 4 ? 0 : Math.min(CANOPY.length, 1 + (s - 4) * 2 + 2)
  const size = s < 4 ? 1 : Math.min(1, 0.62 + (s - 4) * 0.075)
  const dots = (every: number, color: string, r: number, petals: boolean) =>
    CANOPY.slice(0, n).flatMap(([x, y, cr], i) => [0, 1, 2].filter(k => (i + k) % every === 0).map(k => {
      const a = i * 1.7 + k * 2.1
      const cx = x + Math.cos(a) * cr * 0.6
      const cy = y + Math.sin(a) * cr * 0.6
      return petals
        ? <g key={`${i}${k}`} fill={color}>{[0, 72, 144, 216, 288].map(q => <circle key={q} cx={cx + Math.cos((q * Math.PI) / 180) * r} cy={cy + Math.sin((q * Math.PI) / 180) * r} r={r * 0.75} />)}<circle cx={cx} cy={cy} r={r * 0.6} fill="#f3cd68" /></g>
        : <circle key={`${i}${k}`} cx={cx} cy={cy} r={r} fill={color} />
    }))
  return (
    <svg viewBox="0 0 240 200" className="block w-full" aria-hidden>
      {s >= 11 && <><Small x={34} s={0.9} /><Small x={206} s={0.8} /></>}
      {s >= 12 && <><Small x={62} s={0.62} /><Small x={180} s={0.66} /></>}
      <path d="M-10 184c50-14 90-12 130-12s80-2 130 12v26H-10z" fill="#8fb376" /><path d="M-10 194c70-10 170-10 260 0v16H-10z" fill="#7da065" />
      {s === 1 && <><ellipse cx="120" cy="178" rx="24" ry="8" fill="#80604a" /><path d="M120 158c9 5 9 15 0 19-9-4-9-14 0-19z" fill="#a9754d" /><path d="M118 163q-3 5 0 9" stroke="#d9a878" strokeWidth="1.6" fill="none" strokeLinecap="round" /></>}
      {s === 2 && <><ellipse cx="120" cy="178" rx="24" ry="7" fill="#80604a" /><path d="M120 176v-24" stroke="#6b8a5c" strokeWidth="4" strokeLinecap="round" /><path d="M120 154c-3-14-14-18-24-17 1 12 10 19 24 17zM120 152c2-13 12-18 22-17 0 12-9 18-22 17z" fill="#86ad70" /></>}
      {s === 3 && <><path d="M120 178v-54" stroke="#7a6a48" strokeWidth="5" strokeLinecap="round" />{[[150, -1], [150, 1], [134, -1], [136, 1], [122, -1], [120, 1]].map(([y, d], i) => <path key={i} d={`M120 ${y}c${d! * 4} -13 ${d! * 16} -17 ${d! * 27} -14c0 12 ${d! * -10} 19 ${d! * -27} 14z`} fill={i % 2 ? '#86ad70' : '#76a062'} />)}</>}
      {s >= 4 && (
        <g transform={`translate(120 184) scale(${size}) translate(-120 -184)`}>
          <path d="M108 186c5-22 4-44 2-66h20c-2 22-2 44 4 66z" fill="#80593f" /><path d="M118 140l-26-28M124 132l26-26" stroke="#80593f" strokeWidth="7" strokeLinecap="round" />
          {CANOPY.slice(0, n).map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={['#7da569', '#6b945b', '#8fb679'][i % 3]} />)}
          {s === 7 && dots(2, '#eab4c2', 3.2, false)}
          {(s === 8 || s >= 10) && dots(s === 8 ? 1 : 2, '#f6cdd7', 3.4, true)}
          {s >= 9 && dots(3, '#d9643f', 5, false)}
          {s >= 10 && <path d="M92 118v22M88 140h22" stroke="#6b4a35" strokeWidth="2.5" strokeLinecap="round" />}
        </g>
      )}
    </svg>
  )
}
