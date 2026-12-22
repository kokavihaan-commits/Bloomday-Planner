import { ChevronRight, Minus, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Face, MOODS } from '../art/Face'
import { Button, Card, cx, IconButton, Tabs } from '../components/ui'
import { useTable } from '../data/hooks'
import { logBreathing, saveJournal, setSleep } from '../data/repo'
import type { ISODate, Mood } from '../data/types'
import { addDays, DAY_SHORT, fmtMinutes, weekdayOf } from '../lib/dates'
import { useClock } from '../state/clock'
import { toast } from '../state/ui'

export const MoodPicker = ({ date }: { date: ISODate }) => {
  const mood = useTable('journal').find(j => j.date === date)?.mood ?? null
  return (
    <div role="group" aria-label="Mood" className="flex justify-between sm:gap-1">
      {MOODS.map(m => (
        <button key={m.value} type="button" aria-pressed={mood === m.value} onClick={() => void saveJournal(date, { mood: mood === m.value ? null : (m.value as Mood) })} className={cx('flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[13px] transition', mood === m.value ? 'bg-inset font-semibold' : 'text-muted')}>
          <motion.span animate={{ scale: mood === m.value ? 1.14 : mood === null ? 1 : 0.88 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}><Face mood={m.value} /></motion.span>{m.label}
        </button>
      ))}
    </div>
  )
}
export const MoodCard = () => {
  const { today } = useClock()
  return <Card title="How is today?" action={<a href="#/journal" className="flex min-h-10 items-center text-sm font-medium text-accent-ink">Journal<ChevronRight size={16} /></a>}><MoodPicker date={today} /></Card>
}

const CX = 150
const CY = 148
const R = 118
const spot = (h: number): [number, number] => {
  const a = Math.PI * (1 - h / 12)
  return [CX + Math.cos(a) * R, CY - Math.sin(a) * R]
}
export const Sleep = () => {
  const { today } = useClock()
  const nights = useTable('sleep')
  const saved = nights.find(n => n.date === today)?.minutes ?? null
  const [drag, setDrag] = useState<number | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const minutes = drag ?? saved
  const h = (minutes ?? 480) / 60
  const [x, y] = spot(h)
  const read = (e: PointerEvent): number => {
    const r = svg.current!.getBoundingClientRect()
    const a = Math.atan2(CY - ((e.clientY - r.top) / r.height) * 178, ((e.clientX - r.left) / r.width) * 300 - CX)
    const t = a < -Math.PI / 2 ? Math.PI : Math.max(0, a)
    return Math.round((1 - t / Math.PI) * 48) * 15
  }
  const set = (m: number) => setSleep(today, Math.max(0, Math.min(720, m)))
  const keys = (e: KeyboardEvent): void => {
    const d = { ArrowUp: 15, ArrowRight: 15, ArrowDown: -15, ArrowLeft: -15 }[e.key]
    if (d === undefined) return
    e.preventDefault()
    void set((saved ?? 480) + d)
  }
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  return (
    <section aria-label="Sleep" className="relative overflow-hidden rounded-card p-5 text-white shadow-[var(--shadow)]" style={{ background: 'linear-gradient(170deg,#151d3d,#2c3a6b)' }}>
      <h2 className="text-[26px]">Sleep</h2>
      <svg ref={svg} viewBox="0 0 300 178" className="block w-full">
        {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 83) % 300} cy={(i * 47) % 130} r={0.7 + (i % 3) * 0.5} fill="#fff" opacity=".8" style={i % 5 ? undefined : { animation: `twinkle ${3 + (i % 4)}s ease-in-out infinite` }} />)}
        <path d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}`} fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="6" strokeLinecap="round" />
        {minutes !== null && h > 0 && <path d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${x} ${y}`} fill="none" stroke="#f5dc9a" strokeWidth="6" strokeLinecap="round" />}
        {[0, 3, 6, 9, 12].map(t => { const a = Math.PI * (1 - t / 12); return <text key={t} x={CX + Math.cos(a) * 94} y={CY - Math.sin(a) * 94 + 4} fill="#cfd6f2" fontSize="11" textAnchor="middle">{t}h</text> })}
        <text x={CX} y={CY - 14} textAnchor="middle" fill="#fff" fontSize={minutes === null ? 21 : 40} fontFamily="'Instrument Serif', serif">{minutes === null ? 'Slide the moon' : fmtMinutes(minutes)}</text>
        <text x={CX} y={CY + 8} textAnchor="middle" fill="#cfd6f2" fontSize="12">last night</text>
        <g
          role="slider" tabIndex={0} aria-label="Hours slept" aria-valuemin={0} aria-valuemax={12} aria-valuenow={h} aria-valuetext={minutes === null ? 'Not set' : fmtMinutes(minutes)} onKeyDown={keys}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(read(e)) }} onPointerMove={e => { if (drag !== null) setDrag(read(e)) }}
          onPointerUp={e => void set(read(e)).then(() => setDrag(null))} onPointerCancel={() => setDrag(null)}
          className="cursor-grab touch-none outline-white active:cursor-grabbing" transform={`translate(${x} ${y})`}
        ><circle r="26" fill="transparent" /><circle r="19" fill="#f7e7b4" /><path d="M6-13a14 14 0 1 0 8 20A16 16 0 0 1 6-13z" fill="#e8cd86" /></g>
      </svg>
      <div className="mt-1 flex items-center justify-center gap-2">
        <IconButton label="15 minutes less" className="!bg-white/15 !text-white" onClick={() => void set((saved ?? 480) - 15)}><Minus size={16} /></IconButton>
        <span className="text-sm text-[#cfd6f2]">15 minutes</span>
        <IconButton label="15 minutes more" className="!bg-white/15 !text-white" onClick={() => void set((saved ?? 480) + 15)}><Plus size={16} /></IconButton>
      </div>
      <ul aria-label="Last seven nights" className="mt-3 flex items-end justify-between gap-1.5">
        {week.map(d => {
          const m = nights.find(n => n.date === d)?.minutes
          return (
            <li key={d} className="flex flex-1 flex-col items-center gap-1 text-[11px] text-[#cfd6f2]">
              <span className="flex h-12 w-full max-w-7 items-end overflow-hidden rounded-full bg-white/12"><span className="w-full rounded-full bg-[#f5dc9a]" style={{ height: `${Math.min(100, ((m ?? 0) / 600) * 100)}%` }} /></span>
              <span className="tabular-nums">{m === undefined ? '–' : Math.round((m / 60) * 10) / 10}</span><span>{DAY_SHORT[weekdayOf(d)]}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export const Breathe = () => {
  const [length, setLength] = useState<'1' | '3' | '5' | '10'>('3')
  const [run, setRun] = useState<{ from: number; minutes: number } | null>(null)
  const [now, setNow] = useState(0)
  const live = useRef(run)
  live.current = run
  const end = (minutes: number): void => {
    setRun(null)
    live.current = null
    void logBreathing(minutes)
    toast(minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} of calm` : 'Stopped before the first minute')
  }
  useEffect(() => {
    if (!run) return
    const t = window.setInterval(() => {
      const at = Date.now()
      setNow(at)
      if (at - run.from >= run.minutes * 60_000 && live.current) end(run.minutes)
    }, 200)
    return () => window.clearInterval(t)
  }, [run])
  // Leaving the page keeps the whole minutes already breathed.
  useEffect(() => () => { if (live.current) void logBreathing(Math.min(live.current.minutes, Math.floor((Date.now() - live.current.from) / 60_000))) }, [])
  const passed = run ? Math.max(0, now - run.from) / 1000 : 0
  const inhale = passed % 10 < 4
  const left = run ? Math.max(0, Math.ceil(run.minutes * 60 - passed)) : 0
  return (
    <Card title="Breathe">
      <div className="relative mx-auto grid size-52 place-items-center">
        <motion.svg viewBox="-100 -100 200 200" className="absolute inset-0" aria-hidden initial={false} animate={{ scale: !run ? 0.72 : inhale ? 1 : 0.5, rotate: !run ? 0 : inhale ? 30 : 0, opacity: !run ? 0.85 : inhale ? 1 : 0.7 }} transition={{ duration: !run ? 0.5 : inhale ? 4 : 6, ease: 'easeInOut' }}>
          {Array.from({ length: 8 }, (_, i) => <ellipse key={i} cy="-48" rx="30" ry="48" fill={i % 2 ? 'var(--t-periwinkle-deep)' : 'var(--t-sky-deep)'} opacity=".5" transform={`rotate(${i * 45})`} />)}
        </motion.svg>
        {/* On the card colour, so the words stay readable over the petals */}
        <div className="relative rounded-full bg-card px-4 py-1.5 text-center">
          <p className="font-serif text-2xl leading-tight">{run ? (inhale ? 'Breathe in' : 'Breathe out') : 'Ready'}</p>
          {run && <p className="text-sm tabular-nums text-muted">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-col items-center gap-3">
        {run ? <Button onClick={() => end(Math.floor(passed / 60))}>Finish early</Button> : (
          <>
            <Tabs label="Minutes" value={length} onChange={setLength} options={(['1', '3', '5', '10'] as const).map(v => ({ value: v, label: `${v} min` }))} />
            <Button tone="solid" onClick={() => { setNow(Date.now()); setRun({ from: Date.now(), minutes: Number(length) }) }}>Begin</Button>
          </>
        )}
      </div>
    </Card>
  )
}
