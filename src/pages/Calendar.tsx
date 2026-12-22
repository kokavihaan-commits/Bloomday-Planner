import { DndContext, DragOverlay, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { Check, ChevronLeft, ChevronRight, GripVertical, Minus, Plus, Repeat } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointer } from 'react'
import { ScopeButtons } from '../components/ItemDialog'
import { Button, cx, Dialog, IconButton, SelectField, Tabs, TextField } from '../components/ui'
import { useSettings, useTable } from '../data/hooks'
import { addTask, changeBlockAlways, changeBlockOnce, detachEvent, saveEvent, setItemDone, updateTask } from '../data/repo'
import type { CalEvent, ISODate, Task, Time } from '../data/types'
import { boxOf, layout, nextGap, occursOn } from '../lib/calendar'
import {
  addDays, DAY_NAMES, daysBetween, DAY_SHORT, dayOrder, fmtMinutes, fmtRange, fmtTime, fromMin, monthOf, pretty, prettyMonth, range, shiftMonth, span, toMin, weekDates, weekdayOf, weekStartOf,
} from '../lib/dates'
import { dayItems, type DayItem } from '../lib/schedule'
import { useClock } from '../state/clock'
import { toast, useUI } from '../state/ui'

const HOUR = 52
const SNAP = 15
type View = 'week' | 'day' | 'month'

interface Entry { key: string; title: string; start: Time | null; end: Time | null; item: DayItem | null; event: CalEvent | null }
/** Everything on a date. Schedule blocks and to-dos come from the same function Home uses. */
const useEntries = (): ((d: ISODate) => Entry[]) => {
  const blocks = useTable('scheduleBlocks')
  const logs = useTable('scheduleLog')
  const tasks = useTable('tasks')
  const events = useTable('events')
  const { today } = useClock()
  return useMemo(() => {
    const cache = new Map<ISODate, Entry[]>()
    return d => {
      const hit = cache.get(d)
      if (hit) return hit
      const list: Entry[] = [
        ...events.filter(e => occursOn(e, d)).map(e => ({ key: `event:${e.id}`, title: e.title, start: e.start, end: e.end, item: null, event: e })),
        ...dayItems(blocks, logs, tasks, d, today).filter(i => !i.skipped).map(i => ({ key: i.key, title: i.title, start: i.start, end: i.end, item: i, event: null })),
      ]
      cache.set(d, list)
      return list
    }
  }, [blocks, logs, tasks, events, today])
}
const useDone = (): ((d: ISODate) => number) => {
  const logs = useTable('habitLog')
  return useMemo(() => {
    const m = new Map<ISODate, number>()
    for (const l of logs) if (l.done) m.set(l.date, (m.get(l.date) ?? 0) + 1)
    return d => m.get(d) ?? 0
  }, [logs])
}
const Dots = ({ n }: { n: number }) => (
  <span className="flex h-2 items-center justify-center gap-[3px]" title={n ? `${n} habits done` : undefined}>
    {Array.from({ length: Math.min(n, 5) }, (_, i) => <span key={i} className="size-[5px] rounded-full bg-accent" />)}
    {n > 0 && <span className="sr-only">{n} habits done</span>}
  </span>
)
const openEntry = (e: Entry, date: ISODate): void => useUI.setState(e.item ? { item: { item: e.item, date } } : { event: { event: e.event!, date } })
const newEvent = (date: ISODate, start: Time | null = '09:00', end: Time | null = start && fromMin(toMin(start) + 60)): void =>
  useUI.setState({ event: { event: { start, end }, date } })

/* ---------- week and day grid ---------- */

interface Drag { mode: 'create' | 'move' | 'resize'; entry: Entry | null; from: ISODate; date: ISODate; start: number; end: number; grab: number; moved: boolean }
interface Pending { title: string; once: string; always: string; onOnce: () => Promise<unknown>; onAlways: () => Promise<unknown> }

const Column = ({ date, children, onDown }: { date: ISODate; children: React.ReactNode; onDown: (e: RPointer<HTMLDivElement>) => void }) => {
  const { setNodeRef, isOver } = useDroppable({ id: date })
  return (
    <div ref={setNodeRef} data-date={date} onPointerDown={onDown} className={cx('relative border-l border-line transition-colors', isOver && 'bg-[var(--t-sage)]')} style={{ height: 24 * HOUR }}>
      {Array.from({ length: 23 }, (_, i) => <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ top: (i + 1) * HOUR }} />)}
      {children}
    </div>
  )
}

const TimeGrid = ({ dates, onDay }: { dates: ISODate[]; onDay: (d: ISODate) => void }) => {
  const entries = useEntries()
  const doneOn = useDone()
  const { today, minute } = useClock()
  const { timeFormat } = useSettings()
  const scroller = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const live = useRef<Drag | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)

  useEffect(() => {
    const el = scroller.current!
    el.scrollTop = Math.max(0, (Math.min(minute, 18 * 60) / 60 - 2.5) * HOUR)
    const col = el.querySelector<HTMLElement>(`[data-date="${today}"]`)
    if (col) el.scrollLeft = col.offsetLeft - 56
    // Once a long press has started a drag, the finger must move the event and not the page.
    const hold = (e: TouchEvent): void => { if (live.current) e.preventDefault() }
    el.addEventListener('touchmove', hold, { passive: false })
    return () => el.removeEventListener('touchmove', hold)
  }, []) // only when the grid first opens

  const at = (x: number, y: number): { date: ISODate; min: number } => {
    const cols = [...scroller.current!.querySelectorAll<HTMLElement>('[data-date]')]
    const col = cols.find(c => x < c.getBoundingClientRect().right) ?? cols.at(-1)!
    return { date: col.dataset.date!, min: ((y - col.getBoundingClientRect().top) / HOUR) * 60 }
  }
  const snap = (n: number): number => Math.round(n / SNAP) * SNAP

  const drop = async (d: Drag): Promise<void> => {
    const start = fromMin(d.start)
    const end = fromMin(d.end)
    if (d.mode === 'create') return newEvent(d.date, start, end)
    const e = d.entry!
    if (e.event) {
      const ev = e.event
      if (ev.repeat === 'none') {
        const undo = { ...ev }
        await saveEvent({ ...ev, date: d.date, start, end })
        return toast(`${ev.title} moved`, () => saveEvent(undo))
      }
      return setPending({
        title: ev.title, once: `Just ${pretty(d.from, 'd MMM')}`, always: 'Every one', onOnce: () => detachEvent(ev.id, d.from, { date: d.date, start, end }),
        onAlways: () => saveEvent({ ...ev, date: addDays(ev.date, daysBetween(d.from, d.date)), start, end }),
      })
    }
    const it = e.item!
    if (it.kind === 'task') {
      await updateTask(it.id, { due: d.date, start, end })
      return toast(`${it.title} moved`, () => updateTask(it.id, { due: d.from, start: it.start, end: it.end }))
    }
    setPending({
      title: it.title, once: d.from === today ? 'Just today' : `Just ${pretty(d.from, 'd MMM')}`, always: `Every ${DAY_NAMES[weekdayOf(d.from)]}`,
      onOnce: () => changeBlockOnce(it.id, d.from, { start, end }), onAlways: () => changeBlockAlways(it.id, d.from, { start, end }),
    })
  }

  const begin = (ev: RPointer, make: () => Drag, onTap: () => void): void => {
    if (ev.button !== 0) return
    ev.stopPropagation()
    const { clientX: x0, clientY: y0, pointerType } = ev
    const touch = pointerType !== 'mouse'
    const put = (d: Drag | null): void => { live.current = d; setDrag(d) }
    let armed = !touch
    const wait = touch ? window.setTimeout(() => { armed = true; put({ ...make(), moved: true }); navigator.vibrate?.(8) }, 380) : 0
    const move = (e: PointerEvent): void => {
      const far = Math.hypot(e.clientX - x0, e.clientY - y0) > 6
      if (!armed) { if (far) stop(); return }
      if (!live.current && !far) return
      const d = live.current ?? make()
      const p = at(e.clientX, e.clientY)
      if (d.mode === 'create') {
        const a = d.grab
        const b = snap(p.min)
        put({ ...d, start: Math.max(0, Math.min(a, b)), end: Math.min(1439, Math.max(a + SNAP, b)), moved: true })
      } else if (d.mode === 'resize') put({ ...d, end: Math.max(d.start + SNAP, Math.min(1439, snap(p.min))), moved: true })
      else {
        const len = d.end - d.start
        const start = Math.max(0, Math.min(1440 - SNAP, snap(p.min - d.grab)))
        put({ ...d, date: d.entry?.item?.kind === 'block' ? d.from : p.date, start, end: start + len, moved: true }) // a weekly block stays on its weekday
      }
    }
    const stop = (): void => {
      window.clearTimeout(wait)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
    }
    const cancel = (): void => { stop(); put(null) }
    const up = (): void => {
      stop()
      const d = live.current
      put(null)
      if (d) void drop(d)
      else onTap()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
  }

  const Tickable = ({ e, date }: { e: Entry; date: ISODate }) => e.item && (
    <button
      type="button" role="checkbox" aria-checked={e.item.done} aria-label={`${e.title} done`} onPointerDown={x => x.stopPropagation()} onClick={() => void setItemDone(e.key, date, !e.item!.done)}
      className="-mx-1 -mt-1 grid size-6 shrink-0 place-items-center [[data-short]_&]:mt-0"
    ><span className={cx('grid size-[17px] place-items-center rounded-full border-2', e.item.done ? 'border-accent bg-accent text-on-accent' : 'border-muted bg-card')}>{e.item.done && <Check size={10} strokeWidth={4} />}</span></button>
  )
  const cols = { gridTemplateColumns: `52px repeat(${dates.length}, minmax(${dates.length > 1 ? 122 : 0}px, 1fr))` }

  return (
    <div ref={scroller} className="card thin-scroll relative h-[calc(100dvh-250px)] min-h-[440px] overflow-auto md:h-[calc(100dvh-160px)]">
      <div className={cx(dates.length > 1 && 'min-w-[906px]')}>
        <div className="sticky top-0 z-20 grid border-b border-line bg-card" style={cols}>
          <div className="sticky left-0 z-10 bg-card" />
          {dates.map(d => (
            <button key={d} type="button" onClick={() => onDay(d)} aria-current={d === today ? 'date' : undefined} className="border-l border-line px-1 pb-1.5 pt-2 text-center">
              <span className="block text-[13px] text-muted">{DAY_SHORT[weekdayOf(d)]}</span>
              <span className={cx('mx-auto grid size-9 place-items-center rounded-full font-serif text-2xl leading-none', d === today && 'bg-accent text-on-accent')}>{Number(d.slice(8))}</span><span className="sr-only">{pretty(d, 'MMMM')}, open day</span>
              <Dots n={doneOn(d)} />
            </button>
          ))}
          <div className="sticky left-0 z-10 bg-card pr-1.5 pt-1.5 text-right text-[11px] text-muted">All day</div>
          {dates.map(d => (
            <div key={d} className="thin-scroll max-h-28 min-w-0 space-y-1 overflow-y-auto border-l border-line p-1">
              {entries(d).filter(e => e.start === null).map(e => (
                <div key={e.key} className={cx('flex items-start gap-1 rounded-lg px-1.5 py-1 text-xs', e.item?.kind === 'task' ? 'border border-dashed border-muted' : 'bg-inset')} style={e.event ? { background: `var(--t-${e.event.color})` } : undefined}>
                  <Tickable e={e} date={d} />
                  <button type="button" onClick={() => openEntry(e, d)} className={cx('min-w-0 flex-1 text-left [overflow-wrap:anywhere]', e.item?.done && 'line-through')}>{e.title}{e.item?.kind === 'block' && <Repeat size={10} aria-label="Repeats weekly" className="ml-1 inline" />}</button>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="relative grid" style={cols}>
          <div className="sticky left-0 z-10 bg-card">
            {Array.from({ length: 23 }, (_, i) => <span key={i} className="absolute right-1.5 -translate-y-1/2 text-[11px] text-muted" style={{ top: (i + 1) * HOUR }}>{fmtTime(fromMin((i + 1) * 60), timeFormat)}</span>)}
          </div>
          {dates.map(d => {
            const list = entries(d).filter(e => e.start !== null)
            const boxes = list.map(e => boxOf(e.start!, e.end))
            const placed = layout(boxes.map(b => ({ start: b.start, end: Math.max(b.end, b.start + 28) })))
            return (
              <Column key={d} date={d} onDown={ev => begin(ev, () => { const g = Math.floor(at(ev.clientX, ev.clientY).min / SNAP) * SNAP; return { mode: 'create', entry: null, from: d, date: d, start: g, end: g + 60, grab: g, moved: false } }, () => { const g = Math.floor(at(ev.clientX, ev.clientY).min / 30) * 30; newEvent(d, fromMin(g)) })}>
                {list.map((e, i) => {
                  const b = boxes[i]!
                  const p = placed[i]!
                  const h = Math.max(24, ((b.end - b.start) / 60) * HOUR - 2)
                  const len = e.end ? span(e.start!, e.end) : 30
                  const over = b.start + len > 1440
                  const base = { entry: e, from: d, date: d, start: b.start, end: b.start + len, moved: false }
                  return (
                    <div
                      key={e.key} data-entry={e.title} data-short={h < 35 ? '' : undefined} onPointerDown={ev => begin(ev, () => ({ ...base, mode: 'move', grab: at(ev.clientX, ev.clientY).min - b.start }), () => openEntry(e, d))}
                      className={cx(
                        'absolute cursor-grab select-none overflow-hidden rounded-[10px] px-1.5 text-xs leading-tight [-webkit-touch-callout:none]', h < 35 ? 'py-0' : 'py-1',
                        e.item?.kind === 'task' && 'border-2 border-dashed border-muted bg-card', e.item?.kind === 'block' && 'border border-line bg-inset', drag?.entry?.key === e.key && drag.from === d && 'opacity-35',
                      )}
                      style={{ top: (b.start / 60) * HOUR + 1, height: h, left: `calc(${(p.col / p.cols) * 100}% + 2px)`, width: `calc(${100 / p.cols}% - 4px)`, ...(e.event && { background: `var(--t-${e.event.color})` }) }}
                    >
                      <div className="flex items-start gap-1.5">
                        <Tickable e={e} date={d} />
                        <button type="button" onClick={ev => { if (ev.detail === 0) openEntry(e, d) }} className="min-h-6 min-w-0 flex-1 text-left [[data-short]_&]:leading-6">
                          <span className={cx('break-words font-medium', h < 35 && 'line-clamp-1', e.item?.done && 'line-through')}>{e.title}{(e.item?.kind === 'block' || (e.event && e.event.repeat !== 'none')) && <Repeat size={10} aria-label="Repeats" className="ml-1 inline" />}</span>
                          {h < 35 && <span className="sr-only">{fmtRange(e.start, e.end, timeFormat)}</span>}
                          {h >= 35 && <span className="block opacity-85">{over ? `${fmtTime(e.start!, timeFormat)} until ${fmtTime(e.end!, timeFormat)} next day` : fmtRange(e.start, e.end, timeFormat)}</span>}
                        </button>
                      </div>
                      {!over && <div aria-hidden className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize" onPointerDown={ev => begin(ev, () => ({ ...base, mode: 'resize', grab: 0 }), () => openEntry(e, d))} />}
                    </div>
                  )
                })}
                {drag && drag.date === d && (
                  <div className="pointer-events-none absolute inset-x-0.5 z-10 rounded-[10px] bg-accent px-2 py-1 text-xs font-medium text-on-accent shadow-lg" style={{ top: (drag.start / 60) * HOUR, height: Math.max(22, ((Math.min(1440, drag.end) - drag.start) / 60) * HOUR) }}>
                    {drag.entry?.title ?? 'New event'}<br />{fmtRange(fromMin(drag.start), fromMin(drag.end), timeFormat)}
                  </div>
                )}
                {d === today && <div aria-hidden className="pointer-events-none absolute inset-x-0 z-[5] h-0.5 bg-[#c2452f]" style={{ top: (minute / 60) * HOUR }}><span className="absolute -left-1 -top-1 size-2.5 rounded-full bg-[#c2452f]" /></div>}
              </Column>
            )
          })}
        </div>
      </div>
      {pending && (
        <Dialog title={pending.title} onClose={() => setPending(null)}>
          <ScopeButtons once={pending.once} always={pending.always} onOnce={() => pending.onOnce().then(() => setPending(null))} onAlways={() => pending.onAlways().then(() => setPending(null))} />
        </Dialog>
      )}
    </div>
  )
}

/* ---------- month ---------- */

const Month = ({ cursor, onDay }: { cursor: ISODate; onDay: (d: ISODate) => void }) => {
  const entries = useEntries()
  const doneOn = useDone()
  const { today } = useClock()
  const { weekStart } = useSettings()
  const month = monthOf(cursor)
  const first = weekStartOf(`${month}-01`, weekStart)
  const last = addDays(shiftMonth(`${month}-01`, 1), -1)
  const days = range(first, addDays(weekStartOf(last, weekStart), 6))
  return (
    <div className="card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-line text-center text-[13px] text-muted">{dayOrder(weekStart).map(d => <span key={d} className="py-2">{DAY_SHORT[d]}</span>)}</div>
      <div className="grid grid-cols-7">
        {days.map((d, i) => {
          const list = entries(d)
          const shown = [...list.filter(e => e.event), ...list.filter(e => e.item?.kind === 'task')]
          return (
            <button key={d} type="button" onClick={() => onDay(d)} aria-label={`${pretty(d)}, ${list.length} things`} aria-current={d === today ? 'date' : undefined} className={cx('flex min-h-20 min-w-0 flex-col items-stretch border-line p-1.5 text-left hover:bg-inset sm:min-h-28', i % 7 > 0 && 'border-l', i > 6 && 'border-t', monthOf(d) !== month && 'text-muted')}>
              <span className={cx('grid size-7 place-items-center self-center rounded-full font-serif text-xl leading-none sm:self-start', d === today && 'bg-accent text-on-accent')}>{Number(d.slice(8))}</span>
              <span className="hidden space-y-0.5 sm:block">
                {shown.slice(0, 2).map(e => <span key={e.key} className={cx('block truncate rounded-md px-1.5 text-xs leading-5 text-ink', !e.event && 'border border-dashed border-muted')} style={e.event ? { background: `var(--t-${e.event.color})` } : undefined}>{e.title}</span>)}
                {shown.length > 2 && <span className="block pl-1.5 text-xs text-muted">{shown.length - 2} more</span>}
              </span>
              <span className="mt-auto flex flex-col items-center gap-1 sm:items-start">{shown.length > 0 && <span className="h-1 w-5 rounded-full sm:hidden" style={{ background: `var(--t-${shown[0]!.event?.color ?? 'slate'}-deep)` }} />}<Dots n={doneOn(d)} /></span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- plan mode ---------- */

const TrayItem = ({ task, onPlace }: { task: Task; onPlace: () => void }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: { task } })
  const change = (d: number) => updateTask(task.id, { minutes: Math.max(15, Math.min(480, task.minutes + d)) })
  return (
    <li ref={setNodeRef} className={cx('rounded-2xl border-2 border-dashed border-muted bg-card p-2', isDragging && 'opacity-40')}>
      <div className="flex items-center gap-1">
        <button type="button" {...attributes} {...listeners} aria-label={`Drag ${task.title} to the calendar`} className="grid size-9 shrink-0 cursor-grab touch-none place-items-center text-muted"><GripVertical size={17} /></button>
        <span className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{task.title}</span>
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className="flex items-center text-sm">
          <IconButton label={`Shorter: ${task.title}`} className="!size-8" onClick={() => void change(-15)}><Minus size={13} /></IconButton>
          <span className="min-w-12 text-center">{fmtMinutes(task.minutes)}</span>
          <IconButton label={`Longer: ${task.title}`} className="!size-8" onClick={() => void change(15)}><Plus size={13} /></IconButton>
        </span>
        <Button small onClick={onPlace} aria-label={`Place ${task.title}`}>Place</Button>
      </div>
    </li>
  )
}
const PlaceDialog = ({ task, dates, onPlace, onClose }: { task: Task; dates: ISODate[]; onPlace: (date: ISODate, at: number) => Promise<boolean>; onClose: () => void }) => {
  const { today } = useClock()
  const [date, setDate] = useState(dates.includes(today) ? today : dates[0]!)
  const [time, setTime] = useState('16:00')
  return (
    <Dialog title={task.title} onClose={onClose}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); void onPlace(date, toMin(time)).then(ok => ok && onClose()) }}>
        <SelectField label="Day" value={date} onChange={setDate} options={dates.map(d => ({ value: d, label: pretty(d) }))} />
        <TextField label="From" type="time" required value={time} onChange={e => setTime(e.target.value)} />
        <p className="text-sm text-muted">If that time is taken, it goes in the next free gap that day.</p>
        <Button type="submit" tone="solid">Place in the day</Button>
      </form>
    </Dialog>
  )
}

export const CalendarPage = () => {
  const { today, minute } = useClock()
  const { weekStart } = useSettings()
  const tasks = useTable('tasks')
  const entries = useEntries()
  const [view, setView] = useState<View>('week')
  const [cursor, setCursor] = useState(today)
  const [plan, setPlan] = useState(false)
  const [placing, setPlacing] = useState<Task | null>(null)
  const [dragging, setDragging] = useState<Task | null>(null)
  const [text, setText] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const dates = view === 'day' ? [cursor] : weekDates(cursor, weekStart)
  const move = (n: number): void => setCursor(view === 'month' ? shiftMonth(cursor, n) : addDays(cursor, view === 'week' ? 7 * n : n))
  const toDay = (d: ISODate): void => { setCursor(d); setView('day') }
  const tray = tasks.filter(t => !t.done && t.start === null).sort((a, b) => a.createdAt - b.createdAt)
  const claimed = tasks.filter(t => t.claimed && t.start && t.end && t.due && dates.includes(t.due)).reduce((n, t) => n + span(t.start!, t.end!), 0)

  const place = async (task: Task, date: ISODate, at: number): Promise<boolean> => {
    const busy = entries(date).filter(e => e.start !== null && e.key !== `task:${task.id}`).map(e => boxOf(e.start!, e.end))
    const start = nextGap(busy, Math.max(0, at), task.minutes)
    if (start === null) {
      toast(`No free gap of ${fmtMinutes(task.minutes)} left on ${pretty(date, 'EEEE')}. Try earlier or another day.`)
      return false
    }
    await updateTask(task.id, { due: date, start, end: fromMin(toMin(start) + task.minutes), claimed: true })
    toast(`${task.title} planned`, () => updateTask(task.id, { due: task.due, start: null, end: null, claimed: false }))
    return true
  }
  const dropped = (e: DragEndEvent): void => {
    setDragging(null)
    const task = (e.active.data.current as { task: Task } | undefined)?.task
    const col = e.over && document.querySelector(`[data-date="${e.over.id}"]`)
    const top = e.active.rect.current.translated?.top
    if (!task || !col || top === undefined) return
    void place(task, String(e.over!.id), Math.round((((top - col.getBoundingClientRect().top) / HOUR) * 60) / SNAP) * SNAP)
  }
  const title = view === 'day' ? pretty(cursor) : view === 'month' ? prettyMonth(monthOf(cursor)) : `${pretty(dates[0]!, 'd MMM')} – ${pretty(dates[6]!, 'd MMM')}`
  return (
    <DndContext sensors={sensors} onDragStart={e => setDragging((e.active.data.current as { task: Task }).task)} onDragEnd={dropped} onDragCancel={() => setDragging(null)} autoScroll={false}>
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-[34px] sm:text-[42px]">{title}</h1>
        <div className="flex items-center">
          <IconButton label="Earlier" onClick={() => move(-1)}><ChevronLeft size={20} /></IconButton>
          <Button small onClick={() => setCursor(today)}>Today</Button>
          <IconButton label="Later" onClick={() => move(1)}><ChevronRight size={20} /></IconButton>
        </div>
        <Tabs tight label="View" value={view} onChange={setView} options={[{ value: 'week', label: 'Week' }, { value: 'day', label: 'Day' }, { value: 'month', label: 'Month' }]} />
        <Button small aria-pressed={plan} tone={plan ? 'solid' : 'soft'} onClick={() => { setPlan(!plan); if (view === 'month') setView('week') }}>Plan</Button>
        <Button small tone="solid" onClick={() => newEvent(view === 'month' ? today : dates.includes(today) ? today : dates[0]!, fromMin(Math.min(23 * 60, Math.ceil((minute + 1) / 60) * 60)))}><Plus size={16} />Event</Button>
      </header>
      <div className={cx('grid gap-4', plan && view !== 'month' && 'lg:grid-cols-[230px_1fr]')}>
        {plan && view !== 'month' && (
          <aside aria-label="Unscheduled" className="card thin-scroll self-start p-4 max-lg:max-h-72 max-lg:overflow-y-auto lg:max-h-[calc(100dvh-160px)] lg:overflow-y-auto">
            <p className="font-serif text-4xl leading-none">{fmtMinutes(claimed)}</p>
            <p className="mb-3 mt-1 text-sm text-muted">claimed for yourself {view === 'day' ? 'this day' : 'this week'}</p>
            <ul className="space-y-2">{tray.map(t => <TrayItem key={t.id} task={t} onPlace={() => setPlacing(t)} />)}</ul>
            {!tray.length && <p className="text-sm text-muted">Nothing waiting. Add something you want time for.</p>}
            <form className="mt-3 flex gap-1.5" onSubmit={e => { e.preventDefault(); if (text.trim()) { void addTask({ title: text.trim(), due: null }); setText('') } }}>
              <input aria-label="Something to make time for" className="field !px-3 text-sm" value={text} placeholder="Paint for a while" onChange={e => setText(e.target.value)} />
              <IconButton type="submit" label="Add to the tray" solid><Plus size={17} /></IconButton>
            </form>
          </aside>
        )}
        <div className="min-w-0">{view === 'month' ? <Month cursor={cursor} onDay={toDay} /> : <TimeGrid key={view} dates={dates} onDay={toDay} />}</div>
      </div>
      <DragOverlay dropAnimation={null}>{dragging && <div className="rounded-xl bg-accent px-3 py-2 text-sm font-medium text-on-accent shadow-xl">{dragging.title}<br />{fmtMinutes(dragging.minutes)}</div>}</DragOverlay>
      {placing && <PlaceDialog task={placing} dates={dates} onPlace={(d, at) => place(placing, d, at)} onClose={() => setPlacing(null)} />}
    </DndContext>
  )
}
