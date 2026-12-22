import { Archive, Check, Ellipsis, Flame, Minus, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { bloomColor, Flower } from '../art/Flower'
import { HabitForm } from '../components/HabitForm'
import { HabitIcon } from '../components/habitIcons'
import { Button, Card, Confirm, cx, Dialog, Empty, IconButton, Ring, TextField } from '../components/ui'
import { useHabits, useSettings, useTable, useTimer } from '../data/hooks'
import { addHabitValue, deleteHabit, setHabitValue, startTimer, stopTimer, timerValue, updateHabit } from '../data/repo'
import type { Habit } from '../data/types'
import { habitState } from '../lib/habits'
import { XP } from '../lib/xp'
import { useClock } from '../state/clock'
import { toast } from '../state/ui'

const Garland = ({ habits, open }: { habits: Habit[]; open: boolean[] }) => (
  <div aria-hidden className="relative mx-4 mb-2 h-16">
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 size-full"><path d="M0 4Q50 52 100 4" fill="none" stroke="var(--muted)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" /></svg>
    {habits.map((h, i) => {
      const t = habits.length === 1 ? 0.5 : 0.04 + (0.92 * i) / (habits.length - 1)
      return (
        <span key={h.id} className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${t * 100}%`, top: `${((4 * (1 - t) ** 2 + 104 * t * (1 - t) + 4 * t * t) / 40) * 100}%` }}>
          <motion.span className="size-3 rounded-full border-2 border-muted bg-card" initial={false} animate={{ scale: open[i] ? 0 : 1 }} />
          <motion.svg viewBox="0 0 60 60" className="absolute size-8" initial={false} animate={{ scale: open[i] ? 1 : 0, rotate: open[i] ? 0 : -90 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }}>
            {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="30" cy="16" rx="8" ry="12" fill={bloomColor(h.species)} stroke="var(--muted)" strokeWidth="1.6" transform={`rotate(${a} 30 30)`} />)}
            <circle cx="30" cy="30" r="6.5" fill="#f0c257" />
          </motion.svg>
        </span>
      )
    })}
  </div>
)

const Tile = ({ habit: h }: { habit: Habit }) => {
  const { today } = useClock()
  const { weekStart } = useSettings()
  const logs = useTable('habitLog')
  const timer = useTimer()
  const running = timer?.habitId === h.id ? timer : null
  const [, beat] = useState(0)
  const [menu, setMenu] = useState<'menu' | 'edit' | 'amount' | 'delete' | null>(null)
  const [amount, setAmount] = useState('')
  const [gain, setGain] = useState(false)
  const saved = habitState(h, logs, today, weekStart)
  const live = running && running.date === today ? timerValue(running, Date.now()) : saved.value
  const st = running ? { ...saved, ratio: Math.min(1, live / h.target), text: `${Math.floor(live)}:${String(Math.floor((live % 1) * 60)).padStart(2, '0')} / ${h.target} min` } : saved
  const measured = h.type === 'count' || h.type === 'duration'
  const step = h.type === 'count' && h.target >= 20 ? 5 : 1

  useEffect(() => {
    if (!running) return
    const t = window.setInterval(() => {
      if (timerValue(running, Date.now()) >= running.cap || running.date !== today) void stopTimer()
      beat(n => n + 1)
    }, 1000)
    return () => window.clearInterval(t)
  }, [running, today])

  const was = useRef(saved.done)
  useEffect(() => {
    if (saved.done && !was.current) {
      setGain(true)
      const t = window.setTimeout(() => setGain(false), 1300)
      was.current = saved.done
      return () => window.clearTimeout(t)
    }
    was.current = saved.done
  }, [saved.done])

  const tap = (): void => {
    if (h.type === 'duration') void (running ? stopTimer() : startTimer(h))
    else if (h.type === 'count') void addHabitValue(h.id, today, step)
    else void setHabitValue(h.id, today, saved.done ? 0 : 1)
  }
  const verb = h.type === 'duration' ? (running ? 'Stop timer for' : 'Start timer for') : h.type === 'count' ? `Add ${step} to` : saved.done ? 'Undo' : 'Mark done:'
  return (
    <li className="relative isolate flex h-[172px] flex-col overflow-hidden rounded-tile p-3" style={{ background: `var(--t-${h.tint})` }}>
      {measured && (
        <motion.div aria-hidden className="absolute inset-x-0 bottom-0 -z-10" initial={false} animate={{ height: `${st.ratio * 100}%` }} transition={{ type: 'spring', stiffness: 70, damping: 15 }}>
          <svg viewBox="0 0 400 20" preserveAspectRatio="none" className="absolute bottom-full left-0 -mb-px h-2.5 w-[200%]" style={{ animation: 'wave 5s linear infinite', opacity: st.ratio > 0 && st.ratio < 1 ? 1 : 0 }}><path d="M0 10Q25 0 50 10T100 10T150 10T200 10T250 10T300 10T350 10T400 10V20H0z" fill={`var(--t-${h.tint}-deep)`} /></svg>
          <div className="size-full" style={{ background: `var(--t-${h.tint}-deep)` }} />
        </motion.div>
      )}
      {!measured && <motion.div aria-hidden className="absolute inset-0 -z-10" style={{ background: `var(--t-${h.tint}-deep)` }} initial={false} animate={{ opacity: saved.bloomed ? 1 : 0 }} />}
      <button type="button" aria-label={`${verb} ${h.title}, ${st.text}`} onClick={tap} className="absolute inset-0 z-0 rounded-tile -outline-offset-4" />
      <div className="pointer-events-none flex items-start justify-between">
        <Ring value={st.ratio} size={40} stroke={4} color="var(--text)" track="color-mix(in srgb, var(--text) 18%, transparent)">
          {saved.done ? <Check size={19} strokeWidth={3} /> : <HabitIcon name={h.icon} size={18} />}
        </Ring>
        {(h.type === 'duration' || (h.type === 'count' && saved.value > 0)) && (
          <span className="pointer-events-auto z-10 ml-0.5 mr-auto mt-0.5">
            {h.type === 'duration'
              ? <IconButton label={`${running ? 'Pause' : 'Play'} ${h.title}`} className="!size-9 bg-card !text-ink" onClick={tap}>{running ? <Pause size={15} /> : <Play size={15} />}</IconButton>
              : <IconButton label={`Take ${step} off ${h.title}`} className="!size-9 bg-card !text-ink" onClick={() => void addHabitValue(h.id, today, -Math.min(step, saved.value))}><Minus size={15} /></IconButton>}
          </span>
        )}
        <span className="flex items-center">
          {saved.streak > 0 && <span className="flex items-center gap-0.5 text-[13px] font-semibold" title="Days in a row"><Flame size={14} aria-hidden /><span className="sr-only">Streak </span>{saved.streak}</span>}
          <IconButton label={`More for ${h.title}`} onClick={() => setMenu('menu')} className="pointer-events-auto z-10 -mr-2 -mt-1.5 !text-ink hover:!bg-transparent"><Ellipsis size={18} /></IconButton>
        </span>
      </div>
      <div className="pointer-events-none mt-auto flex items-end justify-between gap-1">
        <div className="min-w-0 flex-1 pb-0.5">
          <p className="line-clamp-2 font-serif text-[21px] leading-[1.05]">{h.title}</p>
          <p className="mt-1 text-[13px]">{st.text}</p>
        </div>
        <Flower species={h.species} open={saved.bloomed} height={84} className="-mb-3 shrink-0" />
      </div>
      <AnimatePresence>
        {gain && <motion.span className="pointer-events-none absolute left-1/2 top-8 z-10 rounded-full bg-card px-3 py-1 text-sm font-bold text-ink" initial={{ opacity: 0, y: 14, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: -14, x: '-50%' }}>+{XP.habit} XP</motion.span>}
      </AnimatePresence>

      {menu === 'menu' && (
        <Dialog title={h.title} onClose={() => setMenu(null)}>
          <div className="grid gap-2">
            {measured && <Button className="!justify-start" onClick={() => { setAmount(String(Math.round(saved.value * 10) / 10)); setMenu('amount') }}><Plus size={17} />Set today’s amount</Button>}
            <Button className="!justify-start" onClick={() => setMenu('edit')}><Pencil size={17} />Edit</Button>
            <Button className="!justify-start" onClick={() => { void updateHabit(h.id, { archived: true }); toast(`${h.title} archived`, () => updateHabit(h.id, { archived: false })) }}><Archive size={17} />Archive, keep its history</Button>
            <Button className="!justify-start" onClick={() => setMenu('delete')}><Trash2 size={17} />Delete</Button>
          </div>
        </Dialog>
      )}
      {menu === 'edit' && <HabitForm habit={h} count={0} onClose={() => setMenu(null)} />}
      {menu === 'amount' && (
        <Dialog title={h.title} onClose={() => setMenu(null)}>
          <form className="space-y-4" onSubmit={e => { e.preventDefault(); void setHabitValue(h.id, today, Number(amount) || 0); setMenu(null) }}>
            <TextField label={`Today, in ${h.type === 'duration' ? 'minutes' : h.unit || 'total'}`} type="number" min={0} step="any" autoFocus value={amount} onChange={e => setAmount(e.target.value)} />
            <Button type="submit" tone="solid">Save amount</Button>
          </form>
        </Dialog>
      )}
      {menu === 'delete' && <Confirm title={`Delete ${h.title}?`} body="Its history and the XP it earned go too. Archive it instead to keep them." action="Delete habit" onYes={() => deleteHabit(h.id)} onClose={() => setMenu(null)} />}
    </li>
  )
}

export const Habits = () => {
  const habits = useHabits()
  const all = useTable('habits')
  const logs = useTable('habitLog')
  const { weekStart } = useSettings()
  const { today } = useClock()
  const [adding, setAdding] = useState(false)
  return (
    <Card title="Habits" className="h-full" action={<IconButton label="Add a habit" solid onClick={() => setAdding(true)}><Plus size={19} /></IconButton>}>
      {habits.length ? (
        <>
          <Garland habits={habits} open={habits.map(h => habitState(h, logs, today, weekStart).bloomed)} />
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">{habits.map(h => <Tile key={h.id} habit={h} />)}</ul>
        </>
      ) : (
        <Empty art={<div className={cx('flex')}><Flower species="poppy" open={false} height={70} /><Flower species="cosmos" open={false} height={90} /></div>} title="The meadow is waiting">
          <p className="mb-3">Plant one small habit. It blooms each day you do it.</p><Button tone="solid" onClick={() => setAdding(true)}>Add a habit</Button>
        </Empty>
      )}
      {adding && <HabitForm count={all.length} onClose={() => setAdding(false)} />}
    </Card>
  )
}
