import { Flame, Umbrella } from 'lucide-react'
import { motion, useAnimationControls } from 'motion/react'
import { useMemo, useState } from 'react'
import { Tree } from '../art/Tree'
import { Bar, Card } from '../components/ui'
import { useHabits, useProgress, useSettings, useTable } from '../data/hooks'
import type { Area } from '../data/types'
import { addDays, pretty, weekStartOf } from '../lib/dates'
import { balance } from '../lib/habits'
import { useClock } from '../state/clock'

export const Orchard = () => {
  const { level, streak } = useProgress()
  const { today } = useClock()
  const shake = useAnimationControls()
  const [falls, setFalls] = useState(0)
  const usedYesterday = streak.usedOn.at(-1) === addDays(today, -1)
  const rested = streak.current === 0 && streak.best > 0
  return (
    <Card title="Orchard" action={<span className="text-sm text-muted">Level {level.level}</span>} className="overflow-hidden">
      <button type="button" aria-label="Shake the leaves" className="relative block w-full rounded-tile bg-[var(--t-sky)]" onClick={() => { setFalls(n => n + 1); void shake.start({ rotate: [0, -2.5, 2.5, -1.5, 1, 0], transition: { duration: 0.6 } }) }}>
        <motion.div animate={shake} style={{ transformOrigin: '50% 95%' }}><Tree level={level.level} /></motion.div>
        {falls > 0 && Array.from({ length: 9 }, (_, i) => (
          <span key={`${falls}-${i}`} aria-hidden className="still pointer-events-none absolute h-3 w-2 rounded-[60%_10%]" style={{ left: `${26 + ((i * 17 + falls * 5) % 48)}%`, top: `${18 + ((i * 11) % 30)}%`, background: ['#7da569', '#e2a24f', '#f0bcc8'][i % 3], ['--dx' as string]: `${((i * 29) % 70) - 35}px`, animation: `leaf ${1.3 + (i % 4) * 0.25}s ease-in ${i * 0.05}s 1`, animationFillMode: 'both' }} />
        ))}
      </button>
      <div className="mt-3 flex items-baseline justify-between"><p className="font-serif text-2xl">{level.name}</p><p className="text-sm text-muted">{level.into} / {level.size} XP</p></div>
      <div className="mt-1.5"><Bar value={level.ratio} label="Progress to the next level" /></div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5"><Flame size={16} aria-hidden />{streak.current} day streak</span>
        <span className="flex items-center gap-1.5"><Umbrella size={16} aria-hidden />{streak.saved} saved {streak.saved === 1 ? 'day' : 'days'} off</span>
      </div>
      <p className="mt-2 text-sm text-muted">{usedYesterday ? 'A saved day covered yesterday. Rest counts too.' : rested ? 'The tree kept everything it grew. Start again whenever you like.' : 'Every seven active days saves you a day off.'}</p>
    </Card>
  )
}

const AREAS: { id: Area; label: string; color: string }[] = [{ id: 'body', label: 'Body', color: '#c9684b' }, { id: 'mind', label: 'Mind', color: '#6f7cc4' }, { id: 'life', label: 'Life', color: '#6f9a5e' }]
export const Balance = () => {
  const habits = useHabits()
  const logs = useTable('habitLog')
  const { today } = useClock()
  const b = useMemo(() => balance(habits, logs, today), [habits, logs, today])
  return (
    <Card title="Life balance">
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 120 120" className="w-32 shrink-0 -rotate-90" aria-hidden>
          {AREAS.map((a, i) => { const r = 52 - i * 15; const c = 2 * Math.PI * r; const v = b[a.id] ?? 0; return <g key={a.id} fill="none" strokeWidth="11" strokeLinecap="round"><circle cx="60" cy="60" r={r} stroke="var(--inset)" /><motion.circle cx="60" cy="60" r={r} stroke={a.color} strokeDasharray={c} initial={false} animate={{ strokeDashoffset: c * (1 - v), opacity: v ? 1 : 0 }} transition={{ duration: 0.4 }} /></g> })}
        </svg>
        <dl className="flex-1 space-y-1.5">{AREAS.map(a => <div key={a.id} className="flex items-center gap-2"><dt className="flex flex-1 items-center gap-2"><span className="size-3 rounded-full" style={{ background: a.color }} />{a.label}</dt><dd className="font-serif text-2xl leading-none">{b[a.id] === null ? '–' : `${Math.round(b[a.id]! * 100)}%`}</dd></div>)}</dl>
      </div>
      <p className="mt-3 text-sm text-muted">{Object.values(b).every(v => v === null) ? 'Give each habit a part of life and the rings will fill.' : 'Habits done over the last seven days.'}</p>
    </Card>
  )
}

export const Consistency = () => {
  const habits = useHabits()
  const logs = useTable('habitLog')
  const { today } = useClock()
  const { weekStart } = useSettings()
  const first = addDays(weekStartOf(today, weekStart), -7 * 13)
  const done = useMemo(() => { const m = new Map<string, number>(); for (const l of logs) if (l.done) m.set(l.date, (m.get(l.date) ?? 0) + 1); return m }, [logs])
  const days = Array.from({ length: 98 }, (_, i) => addDays(first, i))
  const active = days.filter(d => done.has(d)).length
  return (
    <Card title="Consistency" action={<span className="text-sm text-muted">14 weeks</span>}>
      <div role="img" aria-label={`Habits done on ${active} of the last ${days.filter(d => d <= today).length} days`} className="grid grid-flow-col grid-rows-7 gap-[3px]">
        {days.map(d => {
          const n = done.get(d) ?? 0
          const t = n ? 0.25 + 0.75 * Math.min(1, n / Math.max(1, habits.length)) : 0
          return <span key={d} title={d <= today ? `${pretty(d, 'd MMM')}: ${n} done` : undefined} className="aspect-square w-full rounded-[4px]" style={{ background: d > today ? 'transparent' : t ? `color-mix(in srgb, var(--accent) ${Math.round(t * 100)}%, var(--inset))` : 'var(--inset)', outline: d === today ? '1.5px solid var(--text)' : undefined }} />
        })}
      </div>
      <p className="mt-3 text-sm text-muted">{active ? `You showed up on ${active} days.` : 'Each day you finish a habit leaves a mark here.'}</p>
    </Card>
  )
}
