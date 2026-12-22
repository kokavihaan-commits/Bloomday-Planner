import { CalendarDays, Check, Droplet, StickyNote, Wallet, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useSettings } from '../data/hooks'
import { addExpense, addTask, addWater, saveEvent, saveNote } from '../data/repo'
import { CATEGORIES, capturePart, guessCategory, splitParts, type Capture, type Destination } from '../lib/capture'
import { CURRENCIES } from '../lib/money'
import { addHour } from '../lib/capture'
import { useClock } from '../state/clock'
import { toast, useUI } from '../state/ui'
import { Button, Dialog, SelectField, TextField } from './ui'

const PLACES: { value: Destination; label: string; icon: LucideIcon; tint: string }[] = [
  { value: 'event', label: 'Calendar', icon: CalendarDays, tint: 'periwinkle' }, { value: 'task', label: 'To-do', icon: Check, tint: 'peach' },
  { value: 'expense', label: 'Money', icon: Wallet, tint: 'sage' }, { value: 'water', label: 'Water', icon: Droplet, tint: 'sky' }, { value: 'note', label: 'Notes', icon: StickyNote, tint: 'tan' },
]
const ready = (c: Capture): boolean =>
  c.to === 'expense' ? (c.amount ?? 0) > 0 && c.title.trim() !== '' : c.to === 'water' ? c.glasses > 0 : c.title.trim() !== '' && c.date !== ''

export const QuickCapture = () => {
  const close = (): void => useUI.setState({ capture: false })
  const { today, minute } = useClock()
  const { currency } = useSettings()
  const [text, setText] = useState('')
  const [edits, setEdits] = useState<Record<string, Partial<Capture>>>({})
  const [busy, setBusy] = useState(false)
  const parts = splitParts(text).map((raw, i) => ({ key: `${i}:${raw}`, raw, c: { ...capturePart(raw, today, minute), ...edits[`${i}:${raw}`] } }))
  const ok = parts.length > 0 && parts.every(p => ready(p.c)) && !busy
  const save = async (): Promise<void> => {
    if (!ok) return
    setBusy(true)
    for (const { c } of parts) {
      const title = c.title.trim()
      if (c.to === 'event') await saveEvent({ title, date: c.date, start: c.start, end: c.end, color: 'periwinkle', repeat: 'none', until: null, except: [] })
      else if (c.to === 'task') await addTask({ title, due: c.date, start: c.start, end: c.end })
      else if (c.to === 'expense') await addExpense({ title, amount: c.amount!, currency: c.currency ?? currency, category: c.category, date: c.date })
      else if (c.to === 'water') await addWater(c.glasses)
      else await saveNote({ title })
    }
    close()
    toast(parts.length === 1 ? `Saved to ${PLACES.find(p => p.value === parts[0]!.c.to)!.label}` : `${parts.length} things saved`)
  }
  return (
    <Dialog title="What’s on your mind?" onClose={close} wide>
      <textarea
        aria-label="What’s on your mind?" autoFocus rows={3} className="field text-lg" value={text} onChange={e => setText(e.target.value)}
        placeholder="dentist friday 3pm, groceries $42, renew passport"
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void save() } }}
      />
      <p className="mt-2 text-sm text-muted">Separate things with commas or new lines. Nothing is saved until you say so.</p>
      <ul className="mt-4 space-y-3" aria-label="Where each part will go">
        {parts.map(({ key, raw, c }) => {
          const place = PLACES.find(p => p.value === c.to)!
          const edit = (p: Partial<Capture>): void => setEdits({ ...edits, [key]: { ...edits[key], ...p } })
          return (
            <li key={key} className="rounded-tile p-3.5" style={{ background: `var(--t-${place.tint})` }}>
              <div className="grid grid-cols-[1fr_auto] items-end gap-2.5 sm:grid-cols-[150px_1fr]">
                <div className="flex items-end gap-2 max-sm:col-span-2">
                  <place.icon size={20} aria-hidden className="mb-3 shrink-0" />
                  <div className="flex-1"><SelectField label="Goes to" value={c.to} onChange={to => edit({ to, ...(to === 'note' && { title: raw }), ...(to === 'expense' && c.category === 'Other' && { category: guessCategory(raw) }) })} options={PLACES} /></div>
                </div>
                {c.to === 'water'
                  ? <TextField label="Glasses" type="number" min={1} max={30} value={c.glasses || ''} onChange={e => edit({ glasses: Number(e.target.value) })} />
                  : <div className="max-sm:col-span-2"><TextField label="Name" value={c.title} onChange={e => edit({ title: e.target.value })} /></div>}
              </div>
              {(c.to === 'event' || c.to === 'task') && (
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="max-sm:col-span-2"><TextField label="Day" type="date" value={c.date} onChange={e => edit({ date: e.target.value })} /></div>
                  <TextField label="Starts" hint="optional" type="time" value={c.start ?? ''} onChange={e => edit(e.target.value ? { start: e.target.value, end: addHour(e.target.value) } : { start: null, end: null })} />
                  {c.start && <TextField label="Ends" type="time" value={c.end ?? ''} onChange={e => e.target.value && edit({ end: e.target.value })} />}
                </div>
              )}
              {c.to === 'expense' && (
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <TextField label="Amount" type="number" min={0} step="0.01" value={c.amount ?? ''} onChange={e => edit({ amount: e.target.value === '' ? null : Number(e.target.value) })} />
                  <SelectField label="Currency" value={c.currency ?? currency} onChange={v => edit({ currency: v })} options={CURRENCIES.map(x => ({ value: x, label: x }))} />
                  <div className="max-sm:col-span-2"><SelectField label="Category" value={c.category} onChange={category => edit({ category })} options={CATEGORIES.map(x => ({ value: x as string, label: x }))} /></div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <div className="mt-5 flex justify-end"><Button tone="solid" disabled={!ok} onClick={() => void save()}>{parts.length > 1 ? `Save ${parts.length} things` : 'Save'}</Button></div>
    </Dialog>
  )
}
