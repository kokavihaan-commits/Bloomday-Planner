import { ArchiveRestore, ArrowDown, ArrowUp, Download, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Achievements, Improvements } from '../components/EntryList'
import { GoalForm } from '../components/GoalForm'
import { HabitForm } from '../components/HabitForm'
import { HabitIcon } from '../components/habitIcons'
import { ImportButton } from '../components/ImportButton'
import { PhotoButton } from '../components/PhotoButton'
import { ScheduleEditor } from '../components/ScheduleEditor'
import { useScheduleDraft } from '../components/scheduleDraft'
import { SyncCard } from '../components/SyncCard'
import { ThemePicker } from '../components/ThemePicker'
import { Button, Card, Confirm, Dialog, Field, IconButton, PageHead, SelectField, Switch, TextField } from '../components/ui'
import { APP_NAME } from '../config'
import { exportAll } from '../data/backup'
import { WIDGETS } from '../data/defaults'
import { useHabits, useSettings, useTable } from '../data/hooks'
import { deleteEverything, deleteHabit, deleteImage, saveSettings, saveTemplate, updateHabit } from '../data/repo'
import type { Goal, Habit } from '../data/types'
import { CURRENCIES } from '../lib/money'
import { THEMES } from '../lib/themes'
import { useClock } from '../state/clock'
import { toast } from '../state/ui'
import { AboutFields } from './Onboarding'

const Profile = () => {
  const goals = [...useTable('goals')].sort((a, b) => a.order - b.order)
  const [form, setForm] = useState<{ goal?: Goal } | null>(null)
  return (
    <Card title="Profile">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <AboutFields />
          <div><h3 className="mb-2 text-xl">My goals</h3>
            <ul className="mb-2 space-y-1.5">{goals.map(g => <li key={g.id} className="flex items-center rounded-2xl bg-inset pl-4 pr-1"><span className="min-w-0 flex-1 py-2 [overflow-wrap:anywhere]">{g.title}</span><IconButton label={`Edit ${g.title}`} onClick={() => setForm({ goal: g })}><Pencil size={15} /></IconButton></li>)}</ul>
            <Button small onClick={() => setForm({})}><Plus size={15} />New goal</Button>
          </div>
        </div>
        <div className="space-y-5"><div><h3 className="mb-2 text-xl">What I achieved in 2026</h3><Achievements /></div><div><h3 className="mb-2 text-xl">Better in 2027</h3><Improvements /></div></div>
      </div>
      {form && <GoalForm goal={form.goal} onClose={() => setForm(null)} />}
    </Card>
  )
}
const Schedule = () => {
  const draft = useScheduleDraft()
  const blocked = draft.needsDays || draft.homeless.length > 0
  useEffect(() => {
    if (!draft.dirty) return
    const warn = (e: BeforeUnloadEvent): void => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [draft.dirty])
  const save = async (): Promise<void> => {
    await saveTemplate(draft.toSave())
    draft.saved()
    toast('Week saved, from today on')
  }
  return (
    <Card title="Weekly schedule" id="schedule" action={<Button tone="solid" disabled={!draft.dirty || blocked} onClick={() => void save()}>Save week</Button>}>
      <p className="mb-4 text-muted">{blocked ? 'Some lines still need a day before this can be saved.' : draft.dirty ? 'Not saved yet. Changes start today and past days stay as they were.' : 'Changes start today and past days stay as they were.'}</p>
      <ScheduleEditor draft={draft} />
    </Card>
  )
}
const Habits = () => {
  const habits = useHabits()
  const archived = useTable('habits').filter(h => h.archived)
  const [form, setForm] = useState<{ habit?: Habit } | null>(null)
  const [gone, setGone] = useState<Habit | null>(null)
  const move = async (i: number, by: number): Promise<void> => {
    const list = [...habits]
    const [h] = list.splice(i, 1)
    list.splice(i + by, 0, h!)
    await Promise.all(list.map((x, order) => updateHabit(x.id, { order })))
  }
  return (
    <Card title="Habits" action={<Button small onClick={() => setForm({})}><Plus size={15} />New habit</Button>}>
      {!habits.length && <p className="text-muted">No habits yet.</p>}
      <ul className="space-y-1.5">
        {habits.map((h, i) => (
          <li key={h.id} className="flex items-center gap-1 rounded-2xl py-0.5 pl-3 pr-1 text-ink" style={{ background: `var(--t-${h.tint})` }}>
            <HabitIcon name={h.icon} size={17} /><span className="min-w-0 flex-1 pl-1.5 [overflow-wrap:anywhere]">{h.title}</span>
            <IconButton className="!size-9 !text-ink" label={`Move ${h.title} up`} disabled={i === 0} onClick={() => void move(i, -1)}><ArrowUp size={15} /></IconButton>
            <IconButton className="!size-9 !text-ink" label={`Move ${h.title} down`} disabled={i === habits.length - 1} onClick={() => void move(i, 1)}><ArrowDown size={15} /></IconButton>
            <IconButton className="!size-9 !text-ink" label={`Edit ${h.title}`} onClick={() => setForm({ habit: h })}><Pencil size={15} /></IconButton>
          </li>
        ))}
      </ul>
      {archived.length > 0 && <><h3 className="mb-1 mt-4 text-xl">Archived</h3><ul>{archived.map(h => <li key={h.id} className="flex items-center"><span className="flex-1">{h.title}</span><IconButton label={`Bring back ${h.title}`} onClick={() => void updateHabit(h.id, { archived: false })}><ArchiveRestore size={16} /></IconButton><IconButton label={`Delete ${h.title}`} onClick={() => setGone(h)}><Trash2 size={16} /></IconButton></li>)}</ul></>}
      {form && <HabitForm habit={form.habit} count={habits.length} onClose={() => setForm(null)} />}
      {gone && <Confirm title={`Delete ${gone.title}?`} body="Its history and the XP it earned go too." action="Delete habit" onYes={() => deleteHabit(gone.id)} onClose={() => setGone(null)} />}
    </Card>
  )
}
const Look = () => {
  const s = useSettings()
  const photo = async (id: string | null): Promise<void> => {
    const old = s.photoId
    await saveSettings({ photoId: id })
    if (old) await deleteImage(old)
  }
  return (
    <Card title="Look">
      <ThemePicker />
      <div className="mt-5 flex flex-wrap items-end gap-4">
        <Field label="Accent colour">{id => <input id={id} type="color" value={s.accent ?? THEMES[s.theme].accent} onChange={e => void saveSettings({ accent: e.target.value })} className="block h-11 w-20 cursor-pointer rounded-xl border border-line bg-inset p-1" />}</Field>
        {s.accent && <Button onClick={() => void saveSettings({ accent: null })}>Use the theme’s own</Button>}
        <PhotoButton label={s.photoId ? 'Change background photo' : 'Use a background photo'} longest={2000} onPhoto={photo} />
        {s.photoId && <Button onClick={() => void photo(null)}>Remove photo</Button>}
      </div>
    </Card>
  )
}
const Basics = () => {
  const s = useSettings()
  const [budget, setBudget] = useState(s.monthlyBudget === null ? '' : String(s.monthlyBudget))
  return (
    <Card title="Money and time">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Monthly budget" hint="optional" type="number" inputMode="decimal" min={0} step="any" value={budget} onChange={e => { setBudget(e.target.value); void saveSettings({ monthlyBudget: Number(e.target.value) > 0 ? Number(e.target.value) : null }) }} />
        <SelectField label="Currency" value={s.currency} onChange={currency => void saveSettings({ currency })} options={[...new Set([...CURRENCIES, s.currency])].map(c => ({ value: c, label: `${c} ${new Intl.DisplayNames('en', { type: 'currency' }).of(c) ?? ''}` }))} />
        <SelectField label="Week starts on" value={String(s.weekStart)} onChange={v => void saveSettings({ weekStart: v === '1' ? 1 : 0 })} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} />
        <SelectField label="Time format" value={s.timeFormat} onChange={timeFormat => void saveSettings({ timeFormat })} options={[{ value: '12', label: '6:30pm' }, { value: '24', label: '18:30' }]} />
      </div>
    </Card>
  )
}
const Widgets = () => {
  const { widgets } = useSettings()
  return <Card title="Home widgets"><p className="mb-2 text-muted">The scene, habits and today’s tasks are always there.</p><div className="grid gap-x-8 sm:grid-cols-2">{WIDGETS.map(w => <Switch key={w.id} label={w.label} on={widgets[w.id]} onChange={on => void saveSettings({ widgets: { ...widgets, [w.id]: on } })} />)}</div></Card>
}
const Data = () => {
  const { today } = useClock()
  const [wiping, setWiping] = useState(false)
  const [word, setWord] = useState('')
  const save = async (): Promise<void> => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await exportAll())], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${APP_NAME.toLowerCase()}-${today}.json`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    toast('Backup downloaded')
  }
  return (
    <Card title="Your data">
      <p className="mb-4 max-w-[62ch] text-muted">Everything lives in this browser. Clearing its site data clears the planner too, so export a backup now and then.</p>
      <div className="flex flex-wrap gap-2">
        <Button tone="solid" onClick={() => void save()}><Download size={17} />Export everything</Button><ImportButton label="Import a backup" ask />
        <Button onClick={() => { setWord(''); setWiping(true) }}><Trash2 size={17} />Delete all data</Button>
      </div>
      {wiping && (
        <Dialog title="Delete all data?" onClose={() => setWiping(false)}>
          <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (word.trim().toLowerCase() === 'delete') void deleteEverything() }}>
            <p className="text-muted">Every task, page, photo and flower on this device goes, and it cannot be undone. Export first if you might want it back.</p>
            <TextField label="Type “delete” to confirm" value={word} onChange={e => setWord(e.target.value)} />
            <Button type="submit" tone="danger" disabled={word.trim().toLowerCase() !== 'delete'}>Delete everything</Button>
          </form>
        </Dialog>
      )}
    </Card>
  )
}
export const SettingsPage = () => (
  <>
    <PageHead title="Settings" />
    <div className="space-y-4">
      <Profile /><Schedule />
      <div className="grid items-start gap-4 lg:grid-cols-2"><Habits /><div className="space-y-4"><Widgets /><Basics /></div></div>
      <Look /><SyncCard /><Data />
    </div>
  </>
)
