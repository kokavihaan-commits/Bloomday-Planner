import { Flame, Moon, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react'
import { useState } from 'react'
import { Flower } from '../art/Flower'
import { Landscape, PALETTE } from '../art/Landscape'
import { cx } from '../components/ui'
import { useHabits, useProfile, useProgress, useSettings, useTable } from '../data/hooks'
import { greetingAt, pretty, type Phase } from '../lib/dates'
import { habitState } from '../lib/habits'
import { useClock } from '../state/clock'

const PHASES: { id: Phase; label: string; icon: typeof Sun }[] = [
  { id: 'dawn', label: 'Dawn', icon: Sunrise }, { id: 'day', label: 'Day', icon: Sun }, { id: 'sunset', label: 'Sunset', icon: Sunset }, { id: 'night', label: 'Night', icon: Moon },
]

export const Hero = () => {
  const { today, phase, minute } = useClock()
  const { name } = useProfile()
  const { weekStart } = useSettings()
  const habits = useHabits()
  const logs = useTable('habitLog')
  const { streak, today: xp } = useProgress()
  const [preview, setPreview] = useState<Phase | null>(null)
  const shown = preview ?? phase
  const open = habits.map(h => habitState(h, logs, today, weekStart).bloomed)
  const dark = shown === 'night' || shown === 'sunset'
  const at = new Date(2000, 0, 1, Math.floor(minute / 60))
  const chip = 'flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium backdrop-blur-sm'
  const glass = dark ? 'bg-[#1a1533]/60 text-white' : 'bg-white/75 text-[#2f2540]'
  return (
    <section aria-label="Today" className="relative isolate h-[430px] overflow-hidden rounded-card border border-line shadow-[var(--shadow)] sm:h-[380px]" style={{ color: PALETTE[shown].ink }}>
      <Landscape phase={shown} className="absolute inset-0 -z-10 size-full" />
      {dark && <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#241c48]/70 via-transparent to-transparent" />}
      <div className="flex flex-wrap items-start justify-between gap-3 p-5 sm:p-7">
        <div className="min-w-0 max-w-full">
          <h1 className="text-[46px] [overflow-wrap:anywhere] sm:text-[64px]">{greetingAt(at)}, {name}</h1>
          <p className="mt-1 font-medium">{pretty(today)}</p>
          <p className="font-medium">{habits.length ? `${open.filter(Boolean).length} of ${habits.length} in bloom` : 'Nothing planted yet'}</p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <div className="flex gap-2">
            <span className={cx(chip, glass)}><Flame size={16} aria-hidden />{streak.current} {streak.current === 1 ? 'day' : 'days'}</span>
            <span className={cx(chip, glass)}><Sparkles size={16} aria-hidden />{xp} XP today</span>
          </div>
          <div role="group" aria-label="Preview the light" className={cx('flex w-fit gap-0.5 rounded-full p-0.5 backdrop-blur-sm', glass)}>
            {PHASES.map(p => (
              <button key={p.id} type="button" aria-label={p.label} title={p.label} aria-pressed={shown === p.id} onClick={() => setPreview(p.id === phase || p.id === preview ? null : p.id)} className={cx('grid size-8 place-items-center rounded-full', shown === p.id && (dark ? 'bg-white text-[#241c48]' : 'bg-[#2f2540] text-white'))}><p.icon size={15} /></button>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute inset-x-3 bottom-0 flex items-end justify-evenly sm:inset-x-8">
        {habits.map((h, i) => <Flower key={h.id} species={h.species} open={open[i]!} height={74 + ((i * 37) % 38)} className="min-w-0 max-w-[68px] flex-1" />)}
      </div>
    </section>
  )
}
