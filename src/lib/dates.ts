import { addDays as add, addMonths, differenceInCalendarDays, format, startOfWeek } from 'date-fns'
import type { ISODate, Time, Weekday } from '../data/types'

/** Local calendar date. Deliberately never goes through toISOString(). */
export const toISO = (d: Date): ISODate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Midday avoids every daylight-saving edge when doing date maths. */
export const fromISO = (s: ISODate): Date => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1, 12)
}
export const addDays = (s: ISODate, n: number): ISODate => toISO(add(fromISO(s), n))
export const shiftMonth = (s: ISODate, n: number): ISODate => toISO(addMonths(fromISO(s), n))
export const daysBetween = (a: ISODate, b: ISODate): number => differenceInCalendarDays(fromISO(b), fromISO(a))
export const weekdayOf = (s: ISODate): Weekday => fromISO(s).getDay() as Weekday
export const weekStartOf = (s: ISODate, weekStart: 0 | 1): ISODate =>
  toISO(startOfWeek(fromISO(s), { weekStartsOn: weekStart }))
export const weekDates = (s: ISODate, weekStart: 0 | 1): ISODate[] => {
  const first = weekStartOf(s, weekStart)
  return Array.from({ length: 7 }, (_, i) => addDays(first, i))
}
export const range = (from: ISODate, to: ISODate): ISODate[] => {
  const n = daysBetween(from, to)
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => addDays(from, i))
}
export const monthOf = (s: ISODate): string => s.slice(0, 7)
export const pretty = (s: ISODate, f = 'EEEE, d MMMM'): string => format(fromISO(s), f)
export const prettyMonth = (m: string, f = 'MMMM yyyy'): string => format(fromISO(`${m}-01`), f)

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const MON_FIRST: Weekday[] = [1, 2, 3, 4, 5, 6, 0]
export const dayOrder = (weekStart: 0 | 1): Weekday[] => (weekStart === 1 ? MON_FIRST : [0, 1, 2, 3, 4, 5, 6])

export const toMin = (t: Time): number => {
  const [h, m] = t.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}
/** Wraps around midnight, so 1450 becomes 00:10. */
export const fromMin = (n: number): Time => {
  const w = ((Math.round(n) % 1440) + 1440) % 1440
  return `${String(Math.floor(w / 60)).padStart(2, '0')}:${String(w % 60).padStart(2, '0')}`
}
/** Length in minutes; an end at or before the start means it crosses midnight. */
export const span = (start: Time, end: Time): number => {
  const d = toMin(end) - toMin(start)
  return d > 0 ? d : d + 1440
}
export const nowMinutes = (d: Date): number => d.getHours() * 60 + d.getMinutes()

export const fmtTime = (t: Time, f: '12' | '24'): string => {
  if (f === '24') return t
  const m = toMin(t)
  const h = Math.floor(m / 60)
  const mm = m % 60
  return `${h % 12 === 0 ? 12 : h % 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''}${h < 12 ? 'am' : 'pm'}`
}
export const fmtRange = (a: Time | null, b: Time | null, f: '12' | '24'): string =>
  a === null ? 'Anytime' : b === null ? fmtTime(a, f) : `${fmtTime(a, f)} – ${fmtTime(b, f)}`
export const fmtMinutes = (n: number): string => {
  const h = Math.floor(n / 60)
  const m = Math.round(n % 60)
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`
}

export type Phase = 'dawn' | 'day' | 'sunset' | 'night'
export const phaseAt = (d: Date): Phase => {
  const h = d.getHours()
  return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'sunset' : 'night'
}
export const greetingAt = (d: Date): string => {
  const h = d.getHours()
  return h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening'
}
