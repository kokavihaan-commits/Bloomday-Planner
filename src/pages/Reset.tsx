import { useEffect, useState } from 'react'
import { Flower } from '../art/Flower'
import { Landscape } from '../art/Landscape'
import { AreaField, Button, cx, PageHead, TextField, useAutosave } from '../components/ui'
import { useSettings, useTable } from '../data/hooks'
import { deleteTask, finishReset, saveReset, updateTask } from '../data/repo'
import type { ISODate, WeeklyReset } from '../data/types'
import { addDays, fmtMinutes, pretty, weekdayOf, weekStartOf } from '../lib/dates'
import { useClock } from '../state/clock'
import { go, toast } from '../state/ui'

/** The week being closed. On a Sunday that starts a new week, that is the one that ended yesterday. */
export const useResetWeek = (): { week: ISODate; end: ISODate; next: ISODate } => {
  const { today } = useClock()
  const { weekStart } = useSettings()
  const week = weekStartOf(weekStart === 0 && weekdayOf(today) === 0 ? addDays(today, -1) : today, weekStart)
  return { week, end: addDays(week, 6), next: addDays(week, 7) }
}
const Stats = ({ week, end }: { week: ISODate; end: ISODate }) => {
  const inWeek = (d: ISODate | null): boolean => d !== null && d >= week && d <= end
  const habits = useTable('habitLog').filter(l => l.done && inWeek(l.date)).length
  const blocks = useTable('scheduleLog').filter(l => l.status === 'done' && inWeek(l.date)).length
  const tasks = useTable('tasks').filter(t => t.done && inWeek(t.doneOn)).length
  const pages = useTable('readingLog').filter(l => inWeek(l.date)).reduce((n, l) => n + l.pages, 0)
  const journal = useTable('journal').filter(j => inWeek(j.date) && j.diary.trim()).length
  const nights = useTable('sleep').filter(s => inWeek(s.date))
  const rows: [string, string][] = [[String(habits), 'habits done'], [String(tasks + blocks), 'tasks ticked'], [String(journal), 'journal pages'], [String(pages), 'pages read'], [nights.length ? fmtMinutes(Math.round(nights.reduce((n, s) => n + s.minutes, 0) / nights.length)) : '–', 'average sleep']]
  return <dl className="mb-5 flex flex-wrap gap-x-8 gap-y-3 rounded-tile bg-inset px-5 py-4">{rows.map(([n, l]) => <div key={l} className="flex flex-col-reverse"><dt className="text-sm text-muted">{l}</dt><dd className="font-serif text-4xl leading-none">{n}</dd></div>)}</dl>
}
const Text = ({ week, field, value, label, placeholder }: { week: ISODate; field: 'well' | 'wait' | 'next'; value: string; label: string; placeholder: string }) => {
  const [v, set] = useAutosave(value, x => saveReset(week, { [field]: x }))
  return <AreaField label={label} rows={4} value={v} placeholder={placeholder} onChange={e => set(e.target.value)} />
}
const Unfinished = ({ end, next }: { end: ISODate; next: ISODate }) => {
  const list = useTable('tasks').filter(t => !t.done && t.due !== null && t.due <= end).sort((a, b) => a.due!.localeCompare(b.due!))
  if (!list.length) return <p className="mb-5 rounded-tile bg-inset p-4 text-muted">No unfinished to-dos. Nothing is chasing you.</p>
  return (
    <ul aria-label="Unfinished to-dos" className="mb-5 space-y-2">
      {list.map(t => (
        <li key={t.id} className="flex flex-wrap items-center gap-2 rounded-tile bg-inset py-2 pl-4 pr-2">
          <span className="min-w-40 flex-1 [overflow-wrap:anywhere]">{t.title}<span className="block text-sm text-muted">{pretty(t.due!, 'EEE d MMM')}</span></span>
          <Button small aria-label={`Move ${t.title} to next week`} onClick={() => { void updateTask(t.id, { due: next, start: null, end: null }); toast('Moved to next week', () => updateTask(t.id, { due: t.due, start: t.start, end: t.end })) }}>Next week</Button>
          <Button small tone="ghost" aria-label={`Drop ${t.title}`} onClick={async () => toast('Dropped', await deleteTask(t.id))}>Let it go</Button>
        </li>
      ))}
    </ul>
  )
}
const Priorities = ({ week, value }: { week: ISODate; value: string[] }) => {
  const [p, set] = useAutosave(value, v => saveReset(week, { priorities: v }))
  return <fieldset className="mb-5 space-y-3"><legend className="mb-2 font-medium">Three priorities for next week</legend>{p.map((x, i) => <TextField key={i} label={['First', 'Second', 'Third'][i]!} value={x} maxLength={90} onChange={e => set(p.map((y, k) => (k === i ? e.target.value : y)))} />)}</fieldset>
}
const BLANK = ['', '', '']
export const ResetPage = () => {
  const { week, end, next } = useResetWeek()
  const { phase } = useClock()
  const saved: WeeklyReset | undefined = useTable('weeklyResets').find(r => r.week === week)
  const [step, setStep] = useState(0)
  const titles = ['What went well?', 'What can wait?', 'What is next?']
  // Leaving step 3 saves its text first, so finishing always sees the last thing typed.
  useEffect(() => { if (step === 3) void finishReset(week, next) }, [step, week, next])
  return (
    <>
      <PageHead title="Weekly reset" sub={`${pretty(week, 'd MMM')} – ${pretty(end, 'd MMM')}. Take about ten minutes.`} />
      <div className="card mx-auto max-w-3xl overflow-hidden">
        <div className="relative h-40"><Landscape phase={phase} className="absolute inset-0 size-full" /><div aria-hidden className="absolute inset-x-0 bottom-0 flex justify-center gap-10">{(['daisy', 'lavender', 'poppy'] as const).map((s, i) => <Flower key={s} species={s} open={i < step} height={86} />)}</div></div>
        <div className="p-5 sm:p-8">
          {step < 3 ? (
            <>
              <p className="text-sm text-muted">Step {step + 1} of 3</p><h2 className="mb-5 text-[42px]">{titles[step]}</h2>
              {step === 0 && <><Stats week={week} end={end} /><Text key="well" week={week} field="well" value={saved?.well ?? ''} label="Anything you want to remember" placeholder="Even something small." /></>}
              {step === 1 && <><Unfinished end={end} next={next} /><Text key="wait" week={week} field="wait" value={saved?.wait ?? ''} label="What are you putting down for now?" placeholder="It will keep." /></>}
              {step === 2 && <><Priorities week={week} value={saved?.priorities ?? BLANK} /><Text key="next" week={week} field="next" value={saved?.next ?? ''} label="A note to yourself for next week" placeholder="Go gently on Wednesday." /></>}
              <div className="mt-6 flex justify-between">{step > 0 ? <Button onClick={() => setStep(step - 1)}>Back</Button> : <span />}<Button tone="solid" onClick={() => setStep(step + 1)}>{step < 2 ? 'Next' : 'Finish the week'}</Button></div>
            </>
          ) : (
            <div className="text-center"><h2 className="text-[42px]">The week is tucked in</h2><p className="mx-auto mb-6 mt-2 max-w-md text-muted">Your priorities are waiting on {pretty(next)}.</p><div className="flex justify-center gap-2"><Button onClick={() => setStep(0)}>Look again</Button><Button tone="solid" onClick={() => go('home')}>Back home</Button></div></div>
          )}
          {saved?.finished && step === 0 && <p className={cx('mt-4 text-sm text-muted')}>You already finished this one. Changes you make still save.</p>}
        </div>
      </div>
    </>
  )
}
export const ResetNudge = () => {
  const { today } = useClock()
  const { week } = useResetWeek()
  const done = useTable('weeklyResets').some(r => r.week === week && r.finished)
  if (weekdayOf(today) !== 0 || done) return null
  return <section aria-label="Weekly reset" className="flex flex-wrap items-center gap-3 rounded-card bg-[var(--t-sage)] px-5 py-3 text-ink"><p className="min-w-52 flex-1"><b className="block font-serif text-2xl font-normal">It’s Sunday</b>A good evening to close the week and look at the next one.</p><Button tone="solid" onClick={() => go('reset')}>Start the weekly reset</Button></section>
}
