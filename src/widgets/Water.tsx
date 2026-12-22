import { Minus } from 'lucide-react'
import { motion, useAnimationControls } from 'motion/react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Button, Card, IconButton } from '../components/ui'
import { useHabits, useTable } from '../data/hooks'
import { addHabitValue, ensureHabit, setHabitValue, updateHabit } from '../data/repo'
import { useClock } from '../state/clock'

const TOP = 26
const BOTTOM = 196
export const Water = () => {
  const { today } = useClock()
  const habit = useHabits().find(h => h.link === 'water')
  const value = useTable('habitLog').find(l => l.habitId === habit?.id && l.date === today)?.value ?? 0
  const jug = useAnimationControls()
  const svg = useRef<SVGSVGElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const [pours, setPours] = useState(0)
  if (!habit) {
    return <Card title="Drink water"><p className="mb-3 text-muted">Track your glasses here. It adds a water habit to your meadow.</p><Button tone="solid" onClick={() => void ensureHabit('water')}>Start tracking water</Button></Card>
  }
  const target = habit.target
  const shown = drag ?? value
  const level = Math.min(1, shown / target)
  const y = BOTTOM - level * (BOTTOM - TOP - 14)
  const set = (n: number) => setHabitValue(habit.id, today, Math.max(0, n))
  const pour = (): void => {
    setPours(n => n + 1)
    void jug.start({ rotate: [0, -48, -48, 0], x: [0, -10, -10, 0], transition: { duration: 0.9, times: [0, 0.3, 0.7, 1] } })
    void addHabitValue(habit.id, today, 1)
  }
  const read = (e: PointerEvent): number => {
    const r = svg.current!.getBoundingClientRect()
    const at = ((e.clientY - r.top) / r.height) * 212
    return Math.round(Math.max(0, Math.min(1, (BOTTOM - at) / (BOTTOM - TOP - 14))) * target)
  }
  const keys = (e: KeyboardEvent): void => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]
    if (d === undefined) return
    e.preventDefault()
    void set(value + d)
  }
  const wave = 'M0 8Q15 0 30 8T60 8T90 8T120 8T150 8T180 8T210 8T240 8T270 8T300 8T330 8T360 8T390 8T420 8T450 8T480 8V220H0z'
  return (
    <Card title="Drink water" action={<span className="text-muted">{value} of {target}</span>}>
      <svg ref={svg} viewBox="0 0 240 212" className="mx-auto block w-full max-w-[290px]" role="img" aria-label={`A glass, ${value} of ${target} full`}>
        <defs><clipPath id="glass"><path d="M53 14h114l-12 176q-1 8-9 8H74q-8 0-9-8z" /></clipPath></defs>
        <g clipPath="url(#glass)">
          <rect x="50" y="10" width="120" height="192" fill="var(--inset)" />
          <motion.g initial={false} animate={{ y }} transition={drag === null ? { type: 'spring', stiffness: 60, damping: 11 } : { duration: 0 }}>
            <g style={{ animation: 'wave 4s linear infinite', transformBox: 'fill-box' }}><path d={wave} fill="#8fc4dc" /></g>
            <rect y="13" width="240" height="220" fill="#6fafcf" opacity=".55" />
            {level > 0.12 && <g fill="#fff" stroke="#fff" fillOpacity=".34" strokeOpacity=".75" strokeWidth="1.6"><rect x="72" y="-1" width="27" height="27" rx="6" transform="rotate(-14 85 12)" /><rect x="112" y="3" width="25" height="25" rx="6" transform="rotate(11 124 15)" /></g>}
          </motion.g>
          {pours > 0 && Array.from({ length: 7 }, (_, i) => <circle key={`${pours}-${i}`} className="still" cx={76 + i * 11} cy={190 - (i % 3) * 14} r={2 + (i % 3)} fill="#fff" opacity="0" style={{ animation: `rise 1.2s ease-out ${0.35 + i * 0.09}s 1` }} />)}
        </g>
        <g stroke="var(--text)" strokeOpacity=".55" strokeWidth="1.5" strokeLinecap="round">{Array.from({ length: Math.min(target, 12) }, (_, i) => { const m = BOTTOM - ((i + 1) / Math.min(target, 12)) * (BOTTOM - TOP - 14); return <path key={i} d={`M${68 - ((BOTTOM - m) / 184) * 11} ${m}h${i % 2 ? 13 : 7}`} /> })}</g>
        <path d="M53 14h114l-12 176q-1 8-9 8H74q-8 0-9-8z" fill="none" stroke="var(--muted)" strokeWidth="3" strokeLinejoin="round" /><path d="M150 32l-8 130" stroke="#fff" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" />
        <motion.g animate={jug} style={{ transformBox: 'fill-box', transformOrigin: '20% 30%' }}>
          <path d="M190 26l-9-7h44l-3 14 5 40q1 8-8 8h-28q-8 0-7-8z" fill="var(--t-sky)" stroke="var(--muted)" strokeWidth="2.4" strokeLinejoin="round" /><path d="M224 34q16 2 13 20t-13 14" fill="none" stroke="var(--muted)" strokeWidth="4" /><path d="M187 48h37l3 25q1 6-7 6h-29q-7 0-6-6z" fill="#7fb9d4" />
        </motion.g>
        <motion.g
          initial={false} animate={{ y: y + 8 }} transition={drag === null ? { type: 'spring', stiffness: 60, damping: 11 } : { duration: 0 }}
          role="slider" tabIndex={0} aria-label="Water level" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(shown, target)} aria-valuetext={`${shown} glasses`} onKeyDown={keys}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(value) }}
          onPointerMove={e => { if (drag !== null) setDrag(read(e)) }}
          onPointerUp={() => { if (drag !== null) void set(drag).then(() => setDrag(null)) }} onPointerCancel={() => setDrag(null)}
          className="cursor-grab touch-none active:cursor-grabbing"
        >
          <circle cx="34" r="24" fill="transparent" /><path d="M46 0H172" stroke="var(--accent-ink)" strokeWidth="1.5" strokeDasharray="3 4" /><circle cx="34" r="13" fill="var(--accent)" /><path d="M30-3l4-4 4 4M30 3l4 4 4-4" fill="none" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      </svg>
      <div className="mt-3 flex items-center justify-center gap-2">
        <IconButton label="Take back a glass" className="border border-line" disabled={value === 0} onClick={() => void addHabitValue(habit.id, today, -Math.min(1, value))}><Minus size={18} /></IconButton>
        <Button tone="solid" onClick={pour}>Pour a glass</Button>
      </div>
      <div className="mt-3 flex items-center justify-center gap-1 text-sm text-muted">
        Daily target
        <IconButton label="Lower the target" className="!size-9" disabled={target <= 1} onClick={() => void updateHabit(habit.id, { target: target - 1 })}><Minus size={14} /></IconButton>
        <b className="text-ink">{target}</b>
        <IconButton label="Raise the target" className="!size-9" disabled={target >= 20} onClick={() => void updateHabit(habit.id, { target: target + 1 })}><span className="text-lg leading-none">+</span></IconButton>
      </div>
    </Card>
  )
}
