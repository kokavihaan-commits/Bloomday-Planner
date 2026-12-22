import type { CalEvent, ISODate, Time } from '../data/types'
import { daysBetween, fromMin, span, toMin, weekdayOf } from './dates'

export const occursOn = (e: CalEvent, date: ISODate): boolean => {
  if (date < e.date || (e.until && date > e.until) || e.except.includes(date)) return false
  if (date === e.date) return true
  switch (e.repeat) {
    case 'none': return false
    case 'daily': return true
    case 'weekdays': return weekdayOf(date) % 6 !== 0
    case 'weekly': return daysBetween(e.date, date) % 7 === 0
    case 'monthly': return date.slice(8) === e.date.slice(8)
    case 'yearly': return date.slice(5) === e.date.slice(5)
  }
}

export interface Box { start: number; end: number }
export interface Placed { col: number; cols: number }
/** Side-by-side columns for things that overlap. */
export const layout = (items: Box[]): Placed[] => {
  const order = items.map((_, i) => i).sort((a, b) => items[a]!.start - items[b]!.start || items[b]!.end - items[a]!.end)
  const out: Placed[] = items.map(() => ({ col: 0, cols: 1 }))
  let group: number[] = []
  let groupEnd = -1
  let ends: number[] = []
  const close = (): void => {
    for (const i of group) out[i]!.cols = ends.length
    group = []
    ends = []
  }
  for (const i of order) {
    const it = items[i]!
    if (it.start >= groupEnd) close()
    let col = ends.findIndex(e => e <= it.start)
    if (col < 0) col = ends.push(0) - 1
    ends[col] = it.end
    out[i]!.col = col
    group.push(i)
    groupEnd = Math.max(groupEnd, it.end)
  }
  close()
  return out
}
/** Minutes on the start day; anything past midnight is clipped to the bottom of the grid. */
export const boxOf = (start: Time, end: Time | null): Box => {
  const s = toMin(start)
  return { start: s, end: Math.min(1440, s + (end ? span(start, end) : 30)) }
}
/** The first gap at or after `at` that fits, or null if the rest of the day is full. */
export const nextGap = (busy: Box[], at: number, minutes: number): Time | null => {
  let t = at
  for (const b of [...busy].sort((x, y) => x.start - y.start)) {
    if (b.end <= t) continue
    if (b.start >= t + minutes) break
    t = b.end
  }
  return t + minutes <= 1440 ? fromMin(t) : null
}
