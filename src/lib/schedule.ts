import type { ISODate, ScheduleBlock, ScheduleLog, Task, Time, Weekday } from '../data/types'
import { addDays, span, toMin, weekdayOf } from './dates'

export const logId = (blockId: string, date: ISODate): string => `${blockId}|${date}`

/** One thing in a day, whether it came from the weekly template or a to-do. Every view reads these. */
export interface DayItem {
  key: string
  kind: 'block' | 'task'
  id: string
  title: string
  start: Time | null
  end: Time | null
  done: boolean
  skipped: boolean
  /** For to-dos still open from an earlier day. */
  from: ISODate | null
  order: number
}

export const isActiveOn = (b: ScheduleBlock, date: ISODate): boolean =>
  b.weekday === weekdayOf(date) && b.activeFrom <= date && (b.activeTo === null || b.activeTo >= date)

export const blocksForDate = (blocks: ScheduleBlock[], logs: ScheduleLog[], date: ISODate): DayItem[] => {
  const byId = new Map(logs.filter(l => l.date === date).map(l => [l.blockId, l]))
  return blocks
    .filter(b => isActiveOn(b, date))
    .map(b => {
      const log = byId.get(b.id)
      const o = log?.overrides ?? {}
      return {
        key: `block:${b.id}`, kind: 'block', id: b.id, from: null, order: b.order,
        title: o.title ?? b.title,
        start: o.start !== undefined ? o.start : b.start,
        end: o.end !== undefined ? o.end : b.end,
        done: log?.status === 'done',
        skipped: log?.status === 'skipped',
      }
    })
}

export const tasksForDate = (tasks: Task[], date: ISODate, today: ISODate): DayItem[] =>
  tasks
    .filter(t => {
      if (t.due === date) return true
      if (date !== today || t.due === null || t.due > today) return false
      return !t.done || t.doneOn === today // to-dos, unlike the schedule, follow you until done
    })
    .map(t => {
      const late = t.due! < date
      return {
        key: `task:${t.id}`, kind: 'task', id: t.id, title: t.title, start: late ? null : t.start, end: late ? null : t.end,
        done: t.done, skipped: false, from: late ? t.due : null, order: t.createdAt,
      }
    })

export const sortItems = (items: DayItem[]): DayItem[] =>
  [...items].sort((a, b) => {
    if (a.start === null || b.start === null) {
      if (a.start !== b.start) return a.start === null ? 1 : -1
      return a.kind !== b.kind ? (a.kind === 'block' ? -1 : 1) : a.order - b.order
    }
    return toMin(a.start) - toMin(b.start) || a.order - b.order
  })

export const dayItems = (blocks: ScheduleBlock[], logs: ScheduleLog[], tasks: Task[], date: ISODate, today: ISODate): DayItem[] =>
  sortItems([...blocksForDate(blocks, logs, date), ...tasksForDate(tasks, date, today)])

export const nowAndNext = (items: DayItem[], minute: number): { now: string | null; next: string | null } => {
  const timed = items.filter(i => i.start !== null && !i.skipped)
  const now = timed.filter(i => {
    const s = toMin(i.start!)
    return s <= minute && minute < s + (i.end ? span(i.start!, i.end) : 30)
  })
  const next = timed.find(i => toMin(i.start!) > minute && !i.done)
  return { now: now.at(-1)?.key ?? null, next: next?.key ?? null }
}

/* ---------- editing the template without touching the past ---------- */

export interface Draft { weekday: Weekday; title: string; start: Time | null; end: Time | null; fromId?: string }
export interface TemplateChange {
  put: ScheduleBlock[]
  remove: string[]
  /** Today's ticks follow a block to its new version. */
  moveLogs: { from: string; to: string }[]
  /** Blocks that no longer exist from today on. */
  dropLogs: string[]
}

const same = (a: Draft, b: ScheduleBlock): boolean =>
  a.weekday === b.weekday && a.title === b.title && a.start === b.start && a.end === b.end

export const planTemplateChange = (
  existing: ScheduleBlock[], drafts: Draft[], today: ISODate, newId: () => string,
): TemplateChange => {
  const change: TemplateChange = { put: [], remove: [], moveLogs: [], dropLogs: [] }
  const yesterday = addDays(today, -1)
  const open = new Set(existing.filter(b => b.activeTo === null))
  const pairs = new Map<Draft, ScheduleBlock>()
  const pair = (test: (d: Draft, b: ScheduleBlock) => boolean): void => {
    for (const d of drafts) {
      if (pairs.has(d)) continue
      for (const b of open) {
        if (!test(d, b)) continue
        pairs.set(d, b)
        open.delete(b)
        break
      }
    }
  }
  pair((d, b) => d.fromId === b.id)
  pair(same)
  pair((d, b) => d.weekday === b.weekday && d.title.toLowerCase() === b.title.toLowerCase())

  drafts.forEach((d, order) => {
    const old = pairs.get(d)
    const { weekday, title, start, end } = d
    if (old && same(d, old)) {
      if (old.order !== order) change.put.push({ ...old, order })
      return
    }
    if (old && old.activeFrom >= today) {
      change.put.push({ ...old, weekday, title, start, end, order })
      return
    }
    const id = newId()
    change.put.push({ id, weekday, title, start, end, order, activeFrom: today, activeTo: null })
    if (!old) return
    change.put.push({ ...old, activeTo: yesterday })
    if (old.weekday === weekday) change.moveLogs.push({ from: old.id, to: id })
    else change.dropLogs.push(old.id)
  })
  for (const b of open) {
    if (b.activeFrom >= today) change.remove.push(b.id)
    else change.put.push({ ...b, activeTo: yesterday })
    change.dropLogs.push(b.id)
  }
  return change
}
