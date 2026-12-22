import type { Time, Weekday } from '../data/types'
import { fromMin, span, toMin } from './dates'
import { uid } from './id'

export interface ParsedBlock {
  key: string
  weekday: Weekday | null // null: we could not tell which day
  title: string
  start: Time | null
  end: Time | null
  guessed: boolean
  overlap: boolean
  /** Why a person should look at this one, or null when it is clear. */
  check: string | null
}
export interface ParseResult { blocks: ParsedBlock[]; needsDays: boolean }
interface Options { days?: Weekday[]; single?: boolean }

/* ---------- days ---------- */

const DAY = '(?:mon|tue|wed|thu|fri|sat|sun)(?:days?|s(?:days?)?|nesdays?|rs(?:days?)?|r(?:sdays?)?|urdays?)?'
const FULL = /^(?:mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?)$/
const ABBR = /^(?:mon|tues?|weds?|thu|thurs?|fri|sat|sun)$/
const GROUPS: [RegExp, Weekday[]][] = [
  [/^(?:weekdays?|week days)(?![\w])/i, [1, 2, 3, 4, 5]],
  [/^weekends?(?![\w])/i, [6, 0]],
  [/^(?:every ?day|daily|all week)(?![\w])/i, [1, 2, 3, 4, 5, 6, 0]],
]
const DAY_RE = new RegExp(`^${DAY}(?![\\w])`, 'i')
const PREFIX: Record<string, Weekday> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }

const readDay = (s: string): { day: Weekday; length: number } | null => {
  const m = DAY_RE.exec(s)
  const word = m?.[0].toLowerCase()
  if (!word || !(FULL.test(word) || ABBR.test(word))) return null
  return { day: PREFIX[word.slice(0, 3)]!, length: word.length }
}

interface Heading { days: Weekday[]; rest: string; colon: boolean; group: boolean }
const readHeading = (line: string): Heading | null => {
  const s = line.replace(/^[#*_\s]+/, '')
  let days: Weekday[] = []
  let at = 0
  let group = false
  const g = GROUPS.map(([re, d]) => ({ m: re.exec(s), d })).find(x => x.m)
  if (g?.m) {
    days = g.d
    at = g.m[0].length
    group = true
  } else {
    const first = readDay(s)
    if (!first) return null
    days = [first.day]
    at = first.length
    for (;;) {
      const rest = s.slice(at)
      const sep = /^\s*(-|–|—|to\b|through\b|thru\b|,\s*and\b|,|&|\/|\+|and\b)?\s*/i.exec(rest)!
      const next = sep[0] ? readDay(rest.slice(sep[0].length)) : null
      if (!next) break
      if (/^(?:-|–|—|to|through|thru)$/i.test(sep[1] ?? '')) {
        for (let d = days.at(-1)!; d !== next.day; ) {
          d = ((d + 1) % 7) as Weekday
          days.push(d)
        }
      } else days.push(next.day)
      at += sep[0].length + next.length
    }
  }
  const tail = s.slice(at).replace(/^[*_]+/, '')
  const colon = /^\s*:/.test(tail)
  return { days: [...new Set(days)], rest: tail.replace(/^\s*[:\-–—]?\s*/, '').replace(/^[*_]+$/, '').trim(), colon, group }
}

/* ---------- times ---------- */

type Half = 'am' | 'pm' | null
interface RawTime { h: number; m: number; half: Half; bare: boolean }
interface Found { a: RawTime; b: RawTime | null; title: string; check: string | null }

const T = String.raw`(\d{1,2})(?:[:.](\d{2}))?(?:\s*([ap])\.?m\b\.?)?(?![\d]|[:.]\d)`
const UNITS = 'km|kms|k|mi|miles?|m|pages?|chapters?|mins?|minutes?|h|hrs?|hours?|x|times|glass(?:es)?|cups?|reps?|sets?|laps?|kg|lbs?|steps|people|eggs|things?|items?|%'
const UNIT_AFTER = new RegExp(String.raw`^\s*(?:${UNITS})(?![\p{L}])`, 'iu')
const COUNT_BEFORE = /(?:pages?|pp?|chapters?|ch|unit|level|week|day|room|class|grade|year|part|lesson|no|#)\.?\s*$/i
const RANGE_RE = new RegExp(String.raw`(?<![\d:.\/-])${T}\s*(?:-|–|—|to\b|until\b|till\b)\s*${T}`, 'giu')
const SINGLE_RE = new RegExp(String.raw`(?<![\d:.\/-])${T}`, 'giu')

const raw = (h?: string, m?: string, p?: string): RawTime => ({
  h: Number(h), m: Number(m ?? 0), half: p ? (p.toLowerCase() === 'a' ? 'am' : 'pm') : null, bare: m === undefined && !p,
})
const valid = (t: RawTime): boolean => t.m < 60 && t.h <= 24 && !(t.h === 24 && t.m > 0)

const tidy = (s: string): string => {
  let t = s.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s{2,}/g, ' ').trim()
  t = t.replace(/^[\s\-–—:|,;@.=>→]+/, '').replace(/[\s\-–—:|,;@=>→]+$/, '')
  return t.replace(/\s+(?:at|from|@)$/i, '').replace(/^(?:at|from)\s+(?=\S)/i, m => (s.trim().startsWith(m.trim()) ? m : '')).trim()
}
const cut = (s: string, from: number, to: number): string => tidy(`${s.slice(0, from).replace(/\b(?:at|from|@)\s*$/i, '')} ${s.slice(to)}`)

const findTime = (line: string): Found | { a: null; title: string; check: string | null } => {
  for (const m of line.matchAll(RANGE_RE)) {
    const a = raw(m[1], m[2], m[3])
    const b = raw(m[4], m[5], m[6])
    const before = line.slice(0, m.index)
    const after = line.slice(m.index + m[0].length)
    if (a.bare && b.bare && (UNIT_AFTER.test(after) || COUNT_BEFORE.test(before))) continue
    if (!valid(a) || !valid(b)) return { a: null, title: tidy(line), check: 'That time does not exist on a clock.' }
    return finish(line, a, b, m.index, m.index + m[0].length)
  }
  let odd: string | null = null
  for (const m of line.matchAll(SINGLE_RE)) {
    const t = raw(m[1], m[2], m[3])
    const before = line.slice(0, m.index)
    const after = line.slice(m.index + m[0].length)
    if (!t.half && UNIT_AFTER.test(after)) continue
    if (t.bare) {
      const atWord = /\bat\s*$/i.test(before) && valid(t)
      const leads = before.trim() === '' && /^\s+\p{L}/u.test(after) && valid(t)
      if (atWord) return finish(line, t, null, m.index, m.index + m[0].length)
      if (leads) {
        const f = finish(line, t, null, m.index, m.index + m[0].length)
        return { ...f, check: `Read “${m[1]}” as a time. Is that right?` }
      }
      if (after.trim() === '') odd = `Is “${m[1]}” a time? Kept as Anytime for now.`
      continue
    }
    if (!valid(t)) {
      odd = 'That time does not exist on a clock.'
      continue
    }
    return finish(line, t, null, m.index, m.index + m[0].length)
  }
  return { a: null, title: tidy(line) || line.trim(), check: odd }
}
const finish = (line: string, a: RawTime, b: RawTime | null, from: number, to: number): Found => {
  const title = cut(line, from, to)
  const more = [...title.matchAll(SINGLE_RE)].some(m => m[3] !== undefined || (m[2] !== undefined && title.includes(`${m[1]}:${m[2]}`)))
  const check = !title ? 'There is a time here but no name.' : more ? 'More than one time on this line. Only the first was used.' : null
  return { a, b, title: title || 'Untitled', check }
}

/** Minutes since midnight when the text settles it, or null when am/pm is unknown. */
const fixed = (t: RawTime, half: Half = t.half): number | null => {
  if (t.h === 0 || t.h >= 13) return (t.h % 24) * 60 + t.m
  if (!half) return null
  return ((t.h % 12) + (half === 'pm' ? 12 : 0)) * 60 + t.m
}
const either = (t: RawTime): [number, number] => {
  const am = (t.h % 12) * 60 + t.m
  return [am, am + 720]
}
const firstOfDay = (t: RawTime): number => either(t)[t.h >= 5 && t.h <= 11 ? 0 : 1]
const flip = (h: Half): Half => (h === 'am' ? 'pm' : 'am')

interface Resolved { start: number; end: number | null; guessed: boolean; check: string | null }
const resolve = (a: RawTime, b: RawTime | null, prev: number | null): Resolved => {
  let s = fixed(a)
  let e = b ? fixed(b) : null
  let guessed = false
  let check: string | null = null

  if (b && a.half && e === null) {
    e = fixed(b, a.half)!
    if (s! >= e) e = fixed(b, flip(a.half))!
  } else if (b && b.half && s === null) {
    s = fixed(a, b.half)!
    if (s >= e!) s = fixed(a, flip(b.half))!
  }
  if (s === null) {
    guessed = true
    if (prev === null) s = firstOfDay(a)
    else {
      const next = either(a).find(x => x > prev)
      s = next ?? firstOfDay(a)
      if (next === undefined) check = 'This looks earlier than the line above it.'
    }
    if (e !== null && s >= e) {
      const other = either(a).find(x => x < e!)
      if (other !== undefined) s = other
    }
  }
  if (b && e === null) {
    guessed = true
    const from = s
    e = either(b).find(x => x > from) ?? either(b)[0]
  }
  if (e !== null && e === s) {
    e = null
    check = 'Starts and ends at the same time.'
  }
  return { start: s, end: e, guessed, check }
}

/* ---------- lines ---------- */

const BULLET = /^\s*(?:(?:[-*•‣▪◦·–—]|\d{1,2}[.)])\s+|[•‣▪◦·☐☑☒✓✔□■]\uFE0F?\s*|\[[ xX✓]?\]\s*)/u
const strip = (s: string): string => {
  let t = s.trim()
  while (BULLET.test(t)) t = t.replace(BULLET, '')
  return t.trim()
}
const STARTS_WITH_TIME = new RegExp(String.raw`^\s*(?:${T}\s*(?:-|–|—|to\b)\s*${T}|\d{1,2}(?:[:.]\d{2}|\s*[ap]\.?m\b|[:.]\d{2}\s*[ap]\.?m\b))`, 'iu')

interface Line { text: string; note: string | null }

/** "6am gym, 8am school" is two things; "eggs, milk" is one. */
const splitTimed = (s: string): string[] => {
  const parts = s.split(/\s*[,;]\s*/)
  return parts.length > 1 && parts.every(p => STARTS_WITH_TIME.test(p)) ? parts : [s]
}

const resolveDay = (weekday: Weekday | null, lines: Line[]): ParsedBlock[] => {
  let prev: number | null = null
  const out = lines.map((l): ParsedBlock => {
    const base = { key: uid(), weekday, overlap: false }
    if (!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(l.text)) {
      return { ...base, title: l.text, start: null, end: null, guessed: false, check: 'No words on this line.' }
    }
    const f = findTime(l.text)
    if (!f.a) return { ...base, title: f.title, start: null, end: null, guessed: false, check: l.note ?? f.check }
    const r = resolve(f.a, f.b, prev)
    prev = r.start
    return {
      ...base, title: f.title, start: fromMin(r.start), end: r.end === null ? null : fromMin(r.end),
      guessed: r.guessed, check: l.note ?? f.check ?? r.check,
    }
  })
  return finishDay(out)
}

/** Fills in missing ends and marks overlaps for the blocks of one day. */
export const finishDay = (blocks: ParsedBlock[]): ParsedBlock[] => {
  const starts = blocks.flatMap(b => (b.start ? [toMin(b.start)] : [])).sort((a, b) => a - b)
  const filled = blocks.map(b => {
    if (!b.start || b.end) return b
    const s = toMin(b.start)
    const next = starts.find(x => x > s)
    return { ...b, end: fromMin(Math.min(s + 60, next ?? s + 60)) }
  })
  const box = (b: ParsedBlock): [number, number] => [toMin(b.start!), toMin(b.start!) + span(b.start!, b.end!)]
  return filled.map(b => {
    if (!b.start) return { ...b, overlap: false }
    const [s, e] = box(b)
    return { ...b, overlap: filled.some(o => o !== b && o.start && box(o)[0] < e && s < box(o)[1]) }
  })
}

export const parseSchedule = (text: string, opts: Options = {}): ParseResult => {
  const perDay = new Map<Weekday, Line[]>()
  const loose: Line[] = []
  let current: Weekday[] | null = opts.days?.length ? opts.days : null
  let sawHeading = false
  const put = (line: Line): void => {
    if (!current) loose.push(line)
    else for (const d of current) perDay.set(d, [...(perDay.get(d) ?? []), line])
  }

  for (const source of text.split(/\r?\n/)) {
    if (!source.trim()) continue
    const line = strip(source) || source.trim()
    const h = readHeading(line)
    const timed = h ? STARTS_WITH_TIME.test(h.rest) : false
    // "Daily standup" and "Weekend trip" are titles; "Every day 9am standup" is a heading.
    const isHeading = h !== null && (h.colon || !h.rest || timed || !h.group)
    if (!h || !isHeading) {
      splitTimed(line).forEach(t => put({ text: t, note: null }))
      continue
    }
    if (opts.single) {
      const own = h.days.length === 1 && h.days[0] === opts.days?.[0]
      if (own) {
        if (h.rest) splitTimed(h.rest).forEach(t => put({ text: t, note: null }))
      } else put({ text: line, note: 'This names a different day. Use the whole-week box for that.' })
      continue
    }
    sawHeading = true
    current = h.days
    const unsure = h.rest && !h.colon && !timed ? `Read “${line.slice(0, line.length - h.rest.length).trim()}” as the day.` : null
    if (h.rest) splitTimed(h.rest).forEach(t => put({ text: t, note: unsure }))
  }

  const blocks = resolveDay(null, loose)
  const needsDays = loose.length > 0 && !sawHeading
  if (sawHeading) for (const b of blocks) b.check ??= 'This came before any day name. Pick a day.'
  for (const [d, lines] of perDay) blocks.push(...resolveDay(d, lines))
  return { blocks, needsDays }
}

/* ---------- back to text ---------- */

const label = (t: Time): string => {
  const m = toMin(t)
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`
}
export const serialiseDay = (blocks: Pick<ParsedBlock, 'start' | 'end' | 'title'>[]): string =>
  blocks.map(b => (b.start ? `${label(b.start)}${b.end ? `-${label(b.end)}` : ''} ${b.title}` : b.title)).join('\n')

const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Neighbouring days with the same plan share one heading, such as Monday-Friday. */
export const serialiseWeek = (blocks: ParsedBlock[]): string => {
  const groups: { from: Weekday; to: Weekday; text: string }[] = []
  let last: Weekday | null = null
  for (const d of [1, 2, 3, 4, 5, 6, 0] as Weekday[]) {
    const text = serialiseDay(blocks.filter(b => b.weekday === d))
    const g = groups.at(-1)
    if (text && g && g.text === text && g.to === last) g.to = d
    else if (text) groups.push({ from: d, to: d, text })
    last = d
  }
  return groups.map(g => `${NAMES[g.from]}${g.to === g.from ? '' : `-${NAMES[g.to]}`}\n${g.text}`).join('\n\n')
}
