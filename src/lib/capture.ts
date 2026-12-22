import type { ISODate, Time } from '../data/types'
import { addDays, fromMin, toMin, weekdayOf } from './dates'

export type Destination = 'event' | 'task' | 'expense' | 'water' | 'note'
export interface Capture {
  to: Destination
  title: string
  date: ISODate
  start: Time | null
  end: Time | null
  amount: number | null
  currency: string | null
  category: string
  glasses: number
}

export const CATEGORIES = ['Groceries', 'Eating out', 'Coffee', 'Transport', 'Home', 'Bills', 'Health', 'Fun', 'Clothes', 'Books', 'Gifts', 'Other'] as const
const WORDS: [string, RegExp][] = [
  ['Groceries', /\b(grocer\w*|supermarket|vegetables?|veg|fruit|milk|bread|market)\b/i],
  ['Coffee', /\b(coffee|latte|cappuccino|espresso|tea|chai|cafe|café)\b/i],
  ['Eating out', /\b(lunch|dinner|breakfast|brunch|restaurant|pizza|takeaway|takeout|burger|snacks?|food)\b/i],
  ['Transport', /\b(bus|train|taxi|uber|cab|fuel|petrol|gas|parking|metro|flight|ticket to|auto)\b/i],
  ['Bills', /\b(rent|electric\w*|water bill|internet|wifi|phone bill|bill|insurance|subscription)\b/i],
  ['Health', /\b(pharmacy|medicine|doctor|dentist|gym|vitamins?)\b/i],
  ['Books', /\b(books?|novel|stationery|notebook)\b/i],
  ['Clothes', /\b(shoes|shirt|clothes|jacket|jeans|dress|socks)\b/i],
  ['Gifts', /\b(gifts?|presents?|flowers)\b/i],
  ['Fun', /\b(movie|cinema|game|games|concert|museum|party)\b/i],
  ['Home', /\b(furniture|lamp|cleaning|plants?|repair|kitchen)\b/i],
]
export const guessCategory = (s: string): string => WORDS.find(([, re]) => re.test(s))?.[0] ?? 'Other'

const SYMBOL: Record<string, string> = { '₹': 'INR', $: 'USD', '€': 'EUR', '£': 'GBP' }
const MONEY = /([₹$€£])\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*([₹€£$])/
const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }
const WATER = /^(?:i\s+)?(?:drank|drink|had|have)?\s*(\d+|an?|one|two|three|four|five|six)?\s*(?:more\s+)?(?:(?:glass(?:es)?|cups?)\s*(?:of\s+)?water|water)$/i
const TIME = String.raw`(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?`
const RANGE = new RegExp(String.raw`(?:\b(?:at|from)\s+)?(?<!\d)${TIME}\s*(?:-|–|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b`, 'i')
const SINGLE = /(?:\bat\s+)?(?<![\d:.])(?:(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b|(\d{1,2}):(\d{2})\b)/i
const DAYS = /\b(?:on\s+|next\s+|this\s+)?(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?\b/i
const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*'
const DATE_A = new RegExp(String.raw`\b(?:on\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+${MON}\b`, 'i')
const DATE_B = new RegExp(String.raw`\b(?:on\s+)?${MON}\s+(\d{1,2})(?:st|nd|rd|th)?\b`, 'i')

const clock = (h: string, m: string | undefined, p: string | undefined): number | null => {
  const hh = Number(h)
  const mm = Number(m ?? 0)
  if (mm > 59 || hh > 23 || (p && (hh < 1 || hh > 12))) return null
  return ((p ? (hh % 12) + (p.toLowerCase() === 'pm' ? 12 : 0) : hh) * 60) + mm
}
const monthDay = (d: number, mon: string, today: ISODate): ISODate | null => {
  const m = MONTHS.indexOf(mon.slice(0, 3).toLowerCase()) + 1
  if (d < 1 || d > 31) return null
  const year = Number(today.slice(0, 4))
  const make = (y: number): ISODate => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return make(year) < today ? make(year + 1) : make(year)
}
const clean = (s: string): string => s.replace(/\s{2,}/g, ' ').replace(/^[\s\-–:,]+|[\s\-–:,]+$/g, '').replace(/\s+(?:on|at|for|from)$/i, '').trim()

export const capturePart = (text: string, today: ISODate, nowMin: number): Capture => {
  const base: Capture = {
    to: 'task', title: text.trim(), date: today, start: null, end: null, amount: null, currency: null, category: 'Other', glasses: 1,
  }
  const water = WATER.exec(text.trim())
  if (water && (water[1] || /drank|drink|had|glass|cup/i.test(text))) {
    const n = water[1]?.toLowerCase() ?? '1'
    return { ...base, to: 'water', title: 'Water', glasses: NUMBER[n] ?? Number(n) }
  }
  const money = MONEY.exec(text)
  if (money) {
    const amount = Number((money[2] ?? money[3])!.replaceAll(',', ''))
    const title = clean(text.replace(money[0], ' ').replace(/^\s*(?:spent|paid|bought)\s+/i, '').replace(/^\s*(?:on|for)\s+/i, ''))
    return { ...base, to: 'expense', title: title || 'Something', amount, currency: SYMBOL[(money[1] ?? money[4])!]!, category: guessCategory(title) }
  }

  let rest = text
  let start: number | null = null
  let end: number | null = null
  const r = RANGE.exec(rest)
  if (r) {
    end = clock(r[4]!, r[5], r[6])
    start = clock(r[1]!, r[2], r[3] ?? r[6])
    if (start !== null && end !== null && start >= end && !r[3]) start = clock(r[1]!, r[2], r[6]!.toLowerCase() === 'pm' ? 'am' : 'pm')
    if (start !== null && end !== null) rest = rest.replace(r[0], ' ')
    else start = end = null
  }
  const s = start === null ? SINGLE.exec(rest) : null
  if (s) {
    start = s[1] ? clock(s[1], s[2], s[3]) : clock(s[4]!, s[5], undefined)
    if (start !== null) rest = rest.replace(s[0], ' ')
  }

  let date: ISODate | null = null
  const take = (re: RegExp, f: (m: RegExpExecArray) => ISODate | null): void => {
    const m = date === null ? re.exec(rest) : null
    const d = m && f(m)
    if (!m || !d) return
    date = d
    rest = rest.replace(m[0], ' ')
  }
  take(/\b(?:today|tonight|this (?:morning|afternoon|evening))\b/i, () => today)
  take(/\b(?:tomorrow|tmrw|tmr)\b/i, () => addDays(today, 1))
  take(/\bin (\d{1,3}) days?\b/i, m => addDays(today, Number(m[1])))
  take(DATE_A, m => monthDay(Number(m[1]), m[2]!, today))
  take(DATE_B, m => monthDay(Number(m[2]), m[1]!, today))
  take(DAYS, m => {
    const want = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(m[1]!.slice(0, 3).toLowerCase())
    return addDays(today, ((want - weekdayOf(today) + 6) % 7) + 1) // always a later day, never today
  })

  const title = clean(rest) || text.trim()
  if (start === null) return { ...base, title, date: date ?? today }
  return {
    ...base, to: 'event', title,
    date: date ?? (start < nowMin ? addDays(today, 1) : today),
    start: fromMin(start), end: fromMin(end ?? start + 60),
  }
}

/** Splits on new lines and commas, but not the comma inside 1,200. */
export const splitParts = (text: string): string[] => text.split(/\n|,(?!\d{3}(?!\d))/).map(s => s.trim()).filter(Boolean)
export const capture = (text: string, today: ISODate, nowMin: number): Capture[] => splitParts(text).map(s => capturePart(s, today, nowMin))

export const addHour = (t: Time): Time => fromMin(toMin(t) + 60)
