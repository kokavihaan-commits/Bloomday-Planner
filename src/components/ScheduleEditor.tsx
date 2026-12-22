import { Copy, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useSettings } from '../data/hooks'
import type { Weekday } from '../data/types'
import { DAY_NAMES, DAY_SHORT, dayOrder, fmtRange, fromMin, toMin } from '../lib/dates'
import type { ParsedBlock } from '../lib/parseSchedule'
import type { ScheduleDraft } from './scheduleDraft'
import { Button, cx, Dialog, IconButton, SelectField, Switch, Tabs, TextField } from './ui'

const EXAMPLE = `Mon-Fri
7am Wake up and stretch
8:30-3 School
4 to 5pm Homework
9:30pm Read

Saturday:
10am - 12pm Swimming
Clean room

Sunday: slow day`

const DayPicker = ({ label, days, onChange, skip }: { label: string; days: Weekday[]; onChange: (d: Weekday[]) => void; skip?: Weekday }) => {
  const { weekStart } = useSettings()
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {dayOrder(weekStart).filter(d => d !== skip).map(d => (
        <button
          key={d} type="button" aria-pressed={days.includes(d)} aria-label={DAY_NAMES[d]} onClick={() => onChange(days.includes(d) ? days.filter(x => x !== d) : [...days, d])}
          className={cx('min-h-10 rounded-full border px-3.5 text-sm font-medium', days.includes(d) ? 'border-transparent bg-accent text-on-accent' : 'border-line bg-card')}
        >{DAY_SHORT[d]}</button>
      ))}
    </div>
  )
}

const BlockDialog = ({ block, onSave, onDelete, onClose }: { block: Omit<ParsedBlock, 'key'>; onSave: (p: Partial<ParsedBlock>) => void; onDelete?: () => void; onClose: () => void }) => {
  const { weekStart } = useSettings()
  const [title, setTitle] = useState(block.title)
  const [day, setDay] = useState<Weekday | null>(block.weekday)
  const [timed, setTimed] = useState(block.start !== null)
  const [start, setStart] = useState(block.start ?? '09:00')
  const [end, setEnd] = useState(block.end ?? fromMin(toMin(block.start ?? '09:00') + 60))
  const ok = title.trim() !== '' && day !== null && (!timed || (start !== '' && end !== '' && start !== end))
  return (
    <Dialog title={onDelete ? 'Edit block' : 'Add a block'} onClose={onClose}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (ok) { onSave({ title: title.trim(), weekday: day, start: timed ? start : null, end: timed ? end : null }); onClose() } }}>
        <TextField label="Name" value={title} autoFocus onChange={e => setTitle(e.target.value)} />
        <SelectField label="Day" value={day === null ? '' : String(day)} onChange={v => setDay(v === '' ? null : (Number(v) as Weekday))} options={[...(day === null ? [{ value: '', label: 'Pick a day' }] : []), ...dayOrder(weekStart).map(d => ({ value: String(d), label: DAY_NAMES[d] }))]} />
        <Switch label="At a set time" on={timed} onChange={setTimed} />
        {timed && <div className="grid grid-cols-2 gap-3"><TextField label="Starts" type="time" value={start} onChange={e => setStart(e.target.value)} /><TextField label="Ends" type="time" value={end} onChange={e => setEnd(e.target.value)} /></div>}
        {timed && end < start && <p className="text-sm text-muted">Ends the next morning. It stays on the day it starts.</p>}
        <div className="flex gap-2">
          {onDelete && <Button className="mr-auto" onClick={() => { onDelete(); onClose() }}><Trash2 size={16} />Delete</Button>}
          <Button tone="solid" type="submit" disabled={!ok} className="ml-auto">{onDelete ? 'Save block' : 'Add block'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

export const ScheduleEditor = ({ draft }: { draft: ScheduleDraft }) => {
  const { timeFormat, weekStart } = useSettings()
  const days = dayOrder(weekStart)
  const [tab, setTab] = useState<'week' | `${Weekday}`>('week')
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState<Weekday | null>(null)
  const [picked, setPicked] = useState<Weekday[]>([1, 2, 3, 4, 5])
  const [copying, setCopying] = useState<Weekday[] | null>(null)
  const day = tab === 'week' ? null : (Number(tab) as Weekday)
  const checks = draft.needsDays ? [] : draft.blocks.filter(b => b.check !== null)
  const current = draft.blocks.find(b => b.key === editing)

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(280px,340px)_1fr]">
      <div className="min-w-0 space-y-3">
        <Tabs tight label="Whole week or one day" value={tab} onChange={setTab} options={[{ value: 'week', label: 'Week' }, ...days.map(d => ({ value: `${d}` as const, label: DAY_SHORT[d] }))]} />
        <textarea
          aria-label={day === null ? 'Your whole week' : `Your ${DAY_NAMES[day]}`} spellCheck={false}
          className="field thin-scroll min-h-64 resize-y lg:min-h-[300px]"
          placeholder={day === null ? EXAMPLE : `7am Wake up\n8:30-3 School\nWater the plants`}
          value={day === null ? draft.week : draft.dayText(day)}
          onChange={e => (day === null ? draft.typeWeek(e.target.value) : draft.typeDay(day, e.target.value))}
        />
        {day !== null && <Button small disabled={!draft.onDay(day).length} onClick={() => setCopying([])}><Copy size={15} />Copy this day to…</Button>}
      </div>

      <div className="min-w-0 space-y-3">
        {draft.needsDays && (
          <div className="rounded-tile border border-line bg-inset p-4">
            <p className="mb-3 font-medium">Which days is this for?</p>
            <DayPicker label="Days this applies to" days={picked} onChange={setPicked} />
            <Button small tone="solid" className="mt-3" disabled={!picked.length} onClick={() => draft.chooseDays(picked)}>Use these days</Button>
          </div>
        )}
        {checks.length > 0 && (
          <section aria-label="Check these" className="rounded-tile bg-[var(--t-peach)] p-4 text-ink">
            <h3 className="mb-2 flex items-center gap-2 text-2xl"><TriangleAlert size={18} />Check these</h3>
            <ul className="space-y-2.5">
              {checks.map(b => (
                <li key={b.key} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span className="min-w-0 flex-1 basis-48"><b className="font-semibold">{b.title}</b>{b.weekday !== null && `, ${DAY_SHORT[b.weekday]} ${fmtRange(b.start, b.end, timeFormat)}`}<br /><span className="text-sm">{b.check}</span></span>
                  <span className="flex gap-1.5">
                    {b.weekday !== null && <Button small onClick={() => draft.change(b.key, {})}>Looks right</Button>}
                    <Button small onClick={() => setEditing(b.key)}>{b.weekday === null ? 'Pick a day' : 'Edit'}</Button>
                    <IconButton label={`Remove ${b.title}`} className="!text-ink" onClick={() => draft.remove(b.key)}><Trash2 size={16} /></IconButton>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="grid gap-2 md:grid-cols-4 xl:grid-cols-7">
          {days.map(d => (
            <section key={d} aria-label={DAY_NAMES[d]} className={cx('min-w-0 rounded-tile border bg-card p-2', day === d ? 'border-accent-ink' : 'border-line')}>
              <header className="flex items-center justify-between pl-1.5"><h3 className="text-xl">{DAY_SHORT[d]}</h3><IconButton className="!size-8" label={`Add to ${DAY_NAMES[d]}`} onClick={() => setAdding(d)}><Plus size={15} /></IconButton></header>
              <ul className="mt-1 space-y-1.5">
                {draft.onDay(d).map(b => (
                  <li key={b.key}>
                    <button
                      type="button" onClick={() => setEditing(b.key)} aria-label={`Edit ${b.title}, ${fmtRange(b.start, b.end, timeFormat)}`}
                      className={cx('group w-full rounded-xl border px-2 py-1.5 text-left text-[13px] leading-snug', b.guessed || b.check ? 'border-dashed border-ink bg-[var(--t-peach)]' : 'border-transparent bg-inset')}
                    >
                      <span className="block font-medium [overflow-wrap:anywhere]">{b.title}</span>
                      <span className={cx('block', !b.guessed && !b.check && 'text-muted')}>{fmtRange(b.start, b.end, timeFormat)}{b.guessed && <b className="font-semibold"> guessed</b>}</span>
                      {b.overlap && <span className="block font-medium">Overlaps</span>}
                    </button>
                  </li>
                ))}
                {!draft.onDay(d).length && <li className="px-1.5 pb-1 text-[13px] text-muted">Free</li>}
              </ul>
            </section>
          ))}
        </div>
      </div>

      {current && <BlockDialog key={current.key} block={current} onSave={p => draft.change(current.key, p)} onDelete={() => draft.remove(current.key)} onClose={() => setEditing(null)} />}
      {adding !== null && <BlockDialog block={{ weekday: adding, title: '', start: null, end: null, guessed: false, overlap: false, check: null }} onSave={p => draft.add({ weekday: adding, title: '', start: null, end: null, guessed: false, overlap: false, check: null, ...p })} onClose={() => setAdding(null)} />}
      {copying && day !== null && (
        <Dialog title={`Copy ${DAY_NAMES[day]} to…`} onClose={() => setCopying(null)}>
          <DayPicker label="Copy to" days={copying} onChange={setCopying} skip={day} />
          <p className="my-4 text-muted">This replaces what is on the days you pick.</p>
          <Button tone="solid" disabled={!copying.length} onClick={() => { draft.copyDay(day, copying); setCopying(null) }}>Copy day</Button>
        </Dialog>
      )}
    </div>
  )
}
