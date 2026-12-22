import { Check, Plus, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Flower } from '../art/Flower'
import { Landscape } from '../art/Landscape'
import { Achievements, Improvements } from '../components/EntryList'
import { CategoryField } from '../components/GoalForm'
import { HabitForm } from '../components/HabitForm'
import { HabitIcon } from '../components/habitIcons'
import { ImportButton } from '../components/ImportButton'
import { ScheduleEditor } from '../components/ScheduleEditor'
import { useScheduleDraft } from '../components/scheduleDraft'
import { ThemePicker } from '../components/ThemePicker'
import { Button, cx, IconButton, TextField } from '../components/ui'
import { APP_NAME } from '../config'
import { PRESETS, SPECIES } from '../data/defaults'
import { useHabits, useProfile, useSettings, useTable } from '../data/hooks'
import { addGoal, addHabit, deleteGoal, deleteHabit, saveProfile, saveSettings, saveTemplate } from '../data/repo'
import { prettyMonth } from '../lib/dates'
import { useClock } from '../state/clock'
import { go, toast } from '../state/ui'

type Before = () => Promise<string | null> // an error message stops the step
interface StepProps { before: { current: Before } }
const useBefore = (before: StepProps['before'], f: Before): void => {
  before.current = f
}

const Welcome = () => (
  <div className="space-y-4 text-muted">
    <p className="max-w-[52ch] text-lg">A few small questions, then your planner is ready. Each answer plants a flower below.</p>
    <p className="max-w-[52ch]">Everything stays on this device. Only your name is needed, and you can change every answer later in Settings.</p>
    <ImportButton label="I have a backup file" ask={false} tone="ghost" />
  </div>
)

export const AboutFields = ({ before }: Partial<StepProps>) => {
  const profile = useProfile()
  const [name, setName] = useState(profile.name)
  const [age, setAge] = useState(profile.age === null ? '' : String(profile.age))
  const save: Before = async () => {
    const n = age.trim() === '' ? null : Number(age)
    if (!name.trim()) return 'Add your name so the planner knows how to greet you.'
    if (n !== null && (!Number.isInteger(n) || n < 1 || n > 120)) return 'Age should be a whole number from 1 to 120, or empty.'
    await saveProfile({ name: name.trim(), age: n })
    return null
  }
  if (before) before.current = save
  const blur = before ? undefined : () => void save().then(problem => problem && toast(problem))
  return (
    <div className="grid max-w-md gap-4">
      <TextField label="Your name" value={name} autoFocus={Boolean(before)} maxLength={40} onChange={e => setName(e.target.value)} onBlur={blur} />
      <TextField label="Your age" hint="optional" type="number" inputMode="numeric" min={1} max={120} value={age} onChange={e => setAge(e.target.value)} onBlur={blur} />
    </div>
  )
}

const Goals = ({ before }: StepProps) => {
  const goals = [...useTable('goals')].sort((a, b) => a.order - b.order)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [month, setMonth] = useState('')
  const add = async (): Promise<null> => {
    if (title.trim()) {
      await addGoal({ title: title.trim(), category: category.trim(), month: month || null })
      setTitle('')
      setCategory('')
      setMonth('')
    }
    return null
  }
  useBefore(before, add)
  return (
    <div className="space-y-4">
      {goals.length > 0 && (
        <ul className="space-y-2">
          {goals.map(g => (
            <li key={g.id} className="flex items-center gap-2 rounded-tile bg-inset py-1.5 pl-4 pr-1">
              <span className="min-w-0 flex-1"><b className="font-medium">{g.title}</b><span className="block text-sm text-muted">{[g.category, g.month && prettyMonth(g.month)].filter(Boolean).join(', ')}</span></span>
              <IconButton label={`Remove ${g.title}`} onClick={() => void deleteGoal(g.id)}><Trash2 size={17} /></IconButton>
            </li>
          ))}
        </ul>
      )}
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); void add() }}>
        <TextField label={goals.length ? 'Another goal' : 'A goal'} value={title} maxLength={90} placeholder="Run a 5k without stopping" onChange={e => setTitle(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2"><CategoryField value={category} onChange={setCategory} /><TextField label="Target month" hint="optional" type="month" value={month} onChange={e => setMonth(e.target.value)} /></div>
        <Button type="submit" disabled={!title.trim()}><Plus size={17} />Add goal</Button>
      </form>
    </div>
  )
}

const Week = ({ before }: StepProps) => {
  const draft = useScheduleDraft()
  useBefore(before, async () => {
    if (draft.needsDays) return 'Choose which days this is for first.'
    if (draft.homeless.length) return 'Some lines have no day yet. Pick a day for each, or remove them.'
    if (draft.dirty) {
      await saveTemplate(draft.toSave())
      draft.saved()
    }
    return null
  })
  return <ScheduleEditor draft={draft} />
}

const Care = ({ before }: StepProps) => {
  const habits = useHabits()
  const settings = useSettings()
  const [adding, setAdding] = useState(false)
  const custom = habits.filter(h => !PRESETS.some(p => p.title === h.title))
  useBefore(before, async () => {
    if (!habits.length) return null // skipped: leave every widget on
    const widgets = { ...settings.widgets }
    for (const p of PRESETS) if (p.widget) widgets[p.widget] = habits.some(h => h.link === p.link)
    await saveSettings({ widgets })
    return null
  })
  const pill = (on: boolean): string => cx('flex min-h-12 items-center gap-2.5 rounded-full border px-4 text-left font-medium transition', on ? 'border-ink text-ink' : 'border-line bg-card')
  return (
    <div className="flex flex-wrap gap-2">
      {PRESETS.map(p => {
        const on = habits.find(h => h.title === p.title)
        return (
          <button key={p.title} type="button" aria-pressed={Boolean(on)} className={pill(Boolean(on))} style={on && { background: `var(--t-${p.tint})` }} onClick={() => void (on ? deleteHabit(on.id) : addHabit(p))}>
            {on ? <Check size={18} /> : <HabitIcon name={p.icon} size={18} />}{p.title}
          </button>
        )
      })}
      {custom.map(h => (
        <button key={h.id} type="button" aria-pressed className={pill(true)} style={{ background: `var(--t-${h.tint})` }} onClick={() => void deleteHabit(h.id)}><Check size={18} />{h.title}</button>
      ))}
      <Button className="min-h-12" onClick={() => setAdding(true)}><Plus size={17} />My own</Button>
      {adding && <HabitForm count={habits.length} onClose={() => setAdding(false)} />}
    </div>
  )
}

const STEPS: { title: string; sub?: string; body: (p: StepProps) => ReactNode; wide?: boolean }[] = [
  { title: `Welcome to ${APP_NAME}`, body: () => <Welcome /> },
  { title: 'About you', body: p => <AboutFields {...p} /> },
  { title: 'What are you hoping for?', sub: 'Goals can be big or small. You can add details later.', body: p => <Goals {...p} /> },
  { title: 'What did you achieve in 2026?', sub: 'Big wins, quiet ones, things only you noticed.', body: () => <Achievements /> },
  { title: 'What do you want to do better in 2027?', sub: 'These go on your 2027 board.', body: () => <Improvements /> },
  { title: 'Paste your normal week', sub: 'Each day, the planner turns that day’s part into your tasks. Write it however you like.', body: p => <Week {...p} />, wide: true },
  { title: 'What do you care about?', sub: 'Each one becomes a flower that opens when you do it. It also decides what your home screen shows.', body: p => <Care {...p} /> },
  { title: 'Pick a mood for the place', sub: 'The whole planner changes as you choose.', body: () => <ThemePicker /> },
  { title: 'Your meadow is ready', sub: 'Tomorrow it will be here too, with a fresh set of buds.', body: () => null },
]

export const Onboarding = ({ onDone }: { onDone: () => void }) => {
  const profile = useProfile()
  const { phase } = useClock()
  const step = Math.min(profile.step, STEPS.length - 1)
  const s = STEPS[step]!
  const last = step === STEPS.length - 1
  const before = useRef<Before>(async () => null)
  const panel = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    panel.current?.scrollTo(0, 0)
    if (step > 0 && step !== 1) heading.current?.focus()
  }, [step])

  const move = async (to: number, save: boolean): Promise<void> => {
    setBusy(true)
    const problem = save ? await before.current() : null
    setBusy(false)
    setError(problem)
    if (problem) return
    before.current = async () => null
    if (to === STEPS.length) {
      go('home')
      onDone()
      await saveProfile({ onboarded: true })
    } else await saveProfile({ step: to })
  }

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden">
      <Landscape phase={phase} className="absolute inset-0 size-full" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-[1vw] px-2">
        {STEPS.map((_, i) => (
          <motion.div key={i} initial={false} animate={{ y: i < step || last ? 0 : 130, opacity: i < step || last ? 1 : 0 }} transition={{ type: 'spring', stiffness: 90, damping: 15 }}>
            <Flower species={SPECIES[i]!} open={i < step || last} height={78 + ((i * 29) % 30)} className="w-[9vw] max-w-20" />
          </motion.div>
        ))}
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-[104px] pt-3 sm:px-6">
        <section aria-label="Set up your planner" className={cx('card flex max-h-full w-full flex-col transition-[max-width] duration-300', s.wide ? 'max-w-[1240px]' : 'max-w-2xl')}>
          <div role="img" className="flex justify-center gap-2 pt-5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((_, i) => <span key={i} className={cx('h-2 rounded-full transition-all duration-300', i === step ? 'w-6 bg-accent' : i < step ? 'w-2 bg-accent' : 'w-2 bg-line')} />)}
          </div>
          <div ref={panel} className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-5 sm:px-9">
              <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
                <h1 ref={heading} tabIndex={-1} className="text-[42px] outline-none sm:text-[56px]">{last && profile.name ? `Your meadow is ready, ${profile.name}` : s.title}</h1>
                {s.sub && <p className="mb-6 mt-2 max-w-[60ch] text-muted">{s.sub}</p>}
                <div className={s.sub ? '' : 'mt-6'}>{s.body({ before })}</div>
              </motion.div>
          </div>
          {error && <p role="alert" className="mx-5 rounded-2xl bg-[var(--t-peach)] px-4 py-2 text-ink sm:mx-9">{error}</p>}
          <footer className="flex items-center gap-2 px-5 pb-5 pt-3 sm:px-9">
            {step > 0 && <Button disabled={busy} onClick={() => void move(step - 1, false)}>Back</Button>}
            <span className="flex-1" />
            {step > 1 && step < STEPS.length - 1 && <Button tone="ghost" disabled={busy} onClick={() => void move(step + 1, false)}>Skip</Button>}
            <Button tone="solid" disabled={busy} onClick={() => void move(step + 1, true)}>{step === 0 ? 'Begin' : last ? 'Open my planner' : 'Next'}</Button>
          </footer>
        </section>
      </div>
    </div>
  )
}
