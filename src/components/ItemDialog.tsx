import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTable } from '../data/hooks'
import { changeBlockAlways, changeBlockOnce, deleteTask, setBlockStatus, updateTask } from '../data/repo'
import type { BlockOverrides, ISODate } from '../data/types'
import { DAY_NAMES, fromMin, pretty, toMin, weekdayOf } from '../lib/dates'
import type { DayItem } from '../lib/schedule'
import { useClock } from '../state/clock'
import { toast, useUI } from '../state/ui'
import { Button, Dialog, Switch, TextField } from './ui'

/** The question asked whenever a repeating thing changes. */
export const ScopeButtons = ({ once, always, onOnce, onAlways }: { once: string; always: string; onOnce: () => unknown; onAlways: () => unknown }) => (
  <div className="rounded-tile bg-inset p-4">
    <p className="mb-3 font-medium">Where should this change apply?</p>
    <div className="flex flex-wrap gap-2"><Button tone="solid" onClick={() => void onOnce()}>{once}</Button><Button onClick={() => void onAlways()}>{always}</Button></div>
  </div>
)

export const ItemDialog = ({ item, date }: { item: DayItem; date: ISODate }) => {
  const close = (): void => useUI.setState({ item: null })
  const { today } = useClock()
  const task = useTable('tasks').find(t => t.id === item.id)
  const isBlock = item.kind === 'block'
  const [title, setTitle] = useState(item.title)
  const [due, setDue] = useState(task?.due ?? '')
  const start0 = isBlock ? item.start : (task?.start ?? null)
  const end0 = isBlock ? item.end : (task?.end ?? null)
  const [timed, setTimed] = useState(start0 !== null)
  const [start, setStart] = useState(start0 ?? '09:00')
  const [end, setEnd] = useState(end0 ?? fromMin(toMin(start0 ?? '09:00') + 60))
  const [ask, setAsk] = useState(false)
  const s = timed ? start : null
  const e = timed ? end : null
  const changed: BlockOverrides = {
    ...(title.trim() !== item.title && { title: title.trim() }), ...((s !== start0 || e !== end0) && { start: s, end: e }),
  }
  const ok = title.trim() !== '' && (!timed || (start !== '' && end !== '' && start !== end))
  const dayName = DAY_NAMES[weekdayOf(date)]
  const once = date === today ? 'Just today' : `Just ${pretty(date, 'd MMM')}`

  const save = async (): Promise<void> => {
    if (!ok) return
    if (isBlock) {
      if (Object.keys(changed).length) setAsk(true)
      else close()
      return
    }
    await updateTask(item.id, { title: title.trim(), due: due || null, start: s, end: e })
    close()
  }
  return (
    <Dialog title={isBlock ? 'From your week' : 'To-do'} onClose={close}>
      <form className="space-y-4" onSubmit={ev => { ev.preventDefault(); void save() }}>
        <TextField label="Name" value={title} onChange={ev => { setTitle(ev.target.value); setAsk(false) }} />
        {!isBlock && <TextField label="Day" hint="empty means someday" type="date" value={due} onChange={ev => setDue(ev.target.value)} />}
        <Switch label="At a set time" on={timed} onChange={v => { setTimed(v); setAsk(false) }} />
        {timed && (
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Starts" type="time" value={start} onChange={ev => { setStart(ev.target.value); setAsk(false) }} />
            <TextField label="Ends" type="time" value={end} onChange={ev => { setEnd(ev.target.value); setAsk(false) }} />
          </div>
        )}
        {ask ? (
          <ScopeButtons
            once={once} always={`Every ${dayName}`}
            onOnce={async () => { await changeBlockOnce(item.id, date, changed); close() }}
            onAlways={async () => { await changeBlockAlways(item.id, date, changed); close(); toast(`Every ${dayName} changed, from today on`) }}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {isBlock ? (
              <>
                <Button onClick={async () => { await setBlockStatus(item.id, date, item.skipped ? 'open' : 'skipped'); close() }}>{item.skipped ? 'Bring back' : date === today ? 'Skip today' : 'Skip this day'}</Button>
                <Button tone="ghost" onClick={async () => { await changeBlockAlways(item.id, date, null); close(); toast(`Removed from every ${dayName}. Past days are kept.`) }}>Remove from every {dayName}</Button>
              </>
            ) : (
              <Button onClick={async () => { const undo = await deleteTask(item.id); close(); toast('To-do deleted', undo) }}><Trash2 size={16} />Delete</Button>
            )}
            <Button type="submit" tone="solid" disabled={!ok} className="ml-auto">Save</Button>
          </div>
        )}
      </form>
    </Dialog>
  )
}
