import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { TINTS } from '../data/defaults'
import { deleteEvent, detachEvent, saveEvent } from '../data/repo'
import type { CalEvent, ISODate, Repeat } from '../data/types'
import { addDays, daysBetween, fromMin, pretty, toMin } from '../lib/dates'
import { toast, useUI } from '../state/ui'
import { ScopeButtons } from './ItemDialog'
import { Button, Dialog, SelectField, Switch, TextField, TintPicker } from './ui'

const REPEATS: { value: Repeat; label: string }[] = [
  { value: 'none', label: 'Does not repeat' }, { value: 'daily', label: 'Every day' }, { value: 'weekdays', label: 'Every weekday' },
  { value: 'weekly', label: 'Every week' }, { value: 'monthly', label: 'Every month' }, { value: 'yearly', label: 'Every year' },
]

/** `date` is the day that was opened, which for a repeating event is not always its first day. */
export const EventDialog = ({ event, date }: { event: Partial<CalEvent>; date: ISODate }) => {
  const close = (): void => useUI.setState({ event: null })
  const [e, setE] = useState({
    title: event.title ?? '', date, start: event.start ?? '09:00', end: event.end ?? fromMin(toMin(event.start ?? '09:00') + 60),
    timed: event.start !== null, color: event.color ?? 'sky', repeat: event.repeat ?? 'none', until: event.until ?? '',
  })
  const [ask, setAsk] = useState<'save' | 'delete' | null>(null)
  const patch = (p: Partial<typeof e>): void => { setE({ ...e, ...p }); setAsk(null) }
  const series = event.id !== undefined && (event.repeat ?? 'none') !== 'none'
  const ok = e.title.trim() !== '' && e.date !== '' && (!e.timed || (e.start !== '' && e.end !== '' && e.start !== e.end))
  const row = { title: e.title.trim(), date: e.date, start: e.timed ? e.start : null, end: e.timed ? e.end : null, color: e.color, repeat: e.repeat, until: e.until || null }

  const saveAll = async (): Promise<void> => {
    // Moving one day of a series moves the whole series by the same number of days.
    const first = series ? addDays(event.date!, daysBetween(date, e.date)) : e.date
    await saveEvent({ ...row, date: first, except: event.except ?? [], ...(event.id && { id: event.id }) })
    close()
  }
  const removeAll = async (): Promise<void> => {
    const undo = await deleteEvent(event.id!)
    close()
    toast('Event deleted', undo)
  }
  return (
    <Dialog title={event.id ? 'Event' : 'New event'} onClose={close}>
      <form className="space-y-4" onSubmit={ev => { ev.preventDefault(); if (ok) { if (series) setAsk('save'); else void saveAll() } }}>
        <TextField label="Name" value={e.title} autoFocus onChange={ev => patch({ title: ev.target.value })} placeholder="Dentist" />
        <TextField label="Day" type="date" value={e.date} onChange={ev => patch({ date: ev.target.value })} />
        <Switch label="All day" on={!e.timed} onChange={v => patch({ timed: !v })} />
        {e.timed && <div className="grid grid-cols-2 gap-3"><TextField label="Starts" type="time" value={e.start} onChange={ev => patch({ start: ev.target.value })} /><TextField label="Ends" type="time" value={e.end} onChange={ev => patch({ end: ev.target.value })} /></div>}
        <SelectField label="Repeats" value={e.repeat} onChange={repeat => patch({ repeat })} options={REPEATS} />
        {e.repeat !== 'none' && <TextField label="Until" hint="optional" type="date" min={e.date} value={e.until} onChange={ev => patch({ until: ev.target.value })} />}
        <TintPicker label="Colour" value={e.color} onChange={color => patch({ color })} options={TINTS} />
        {ask ? (
          <ScopeButtons
            once={`Just ${pretty(date, 'd MMM')}`} always="Every one"
            onOnce={async () => { await detachEvent(event.id!, date, ask === 'save' ? row : null); close() }} onAlways={ask === 'save' ? saveAll : removeAll}
          />
        ) : (
          <div className="flex gap-2">
            {event.id && <Button onClick={() => (series ? setAsk('delete') : void removeAll())}><Trash2 size={16} />Delete</Button>}
            <Button type="submit" tone="solid" className="ml-auto" disabled={!ok}>{event.id ? 'Save event' : 'Add event'}</Button>
          </div>
        )}
      </form>
    </Dialog>
  )
}
