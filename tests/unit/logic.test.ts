import { describe, expect, it } from 'vitest'
import type { CalEvent, Habit, HabitLog, ScheduleBlock, ScheduleLog, Task } from '../../src/data/types'
import { boxOf, layout, nextGap, occursOn } from '../../src/lib/calendar'
import { capture } from '../../src/lib/capture'
import { addDays, fmtTime, phaseAt, span, toISO, weekDates } from '../../src/lib/dates'
import { balance, goalCurrent, goalRatio, habitState } from '../../src/lib/habits'
import { currencyFor, summarise } from '../../src/lib/money'
import { dayItems, isActiveOn, nowAndNext, planTemplateChange, type Draft } from '../../src/lib/schedule'
import { computeStreak } from '../../src/lib/streak'
import { TROPHIES } from '../../src/lib/trophies'
import { levelFor, xpForLevel } from '../../src/lib/xp'

const MON = '2026-12-21'
const TUE = '2026-12-22'
const block = (o: Partial<ScheduleBlock> = {}): ScheduleBlock => ({
  id: 'b1', weekday: 1, title: 'School', start: '08:00', end: '14:30', order: 0, activeFrom: '2026-12-01', activeTo: null, ...o,
})
const task = (o: Partial<Task> = {}): Task => ({
  id: 't1', title: 'Renew passport', due: MON, start: null, end: null, minutes: 30, done: false, doneOn: null, claimed: false, createdAt: 1, ...o,
})
const log = (o: Partial<ScheduleLog> = {}): ScheduleLog => ({ id: `b1|${MON}`, blockId: 'b1', date: MON, status: 'open', overrides: {}, ...o })

describe('dates', () => {
  it('uses the local calendar day, even just after midnight', () => {
    expect(toISO(new Date(2026, 11, 22, 0, 5))).toBe(TUE)
    expect(toISO(new Date(2026, 11, 22, 23, 55))).toBe(TUE)
  })
  it('steps over month ends and builds weeks', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(weekDates(TUE, 1)[0]).toBe(MON)
    expect(weekDates(TUE, 0)[0]).toBe('2026-12-20')
  })
  it('formats', () => {
    expect([fmtTime('00:05', '12'), fmtTime('12:00', '12'), fmtTime('18:30', '24')]).toEqual(['12:05am', '12pm', '18:30'])
    expect(span('22:00', '06:00')).toBe(480)
    expect(phaseAt(new Date(2026, 1, 1, 18))).toBe('sunset')
  })
})

describe('today', () => {
  it('mixes schedule and tasks in time order, Anytime last', () => {
    const items = dayItems(
      [block(), block({ id: 'b2', title: 'Tidy', start: null, end: null })], [],
      [task(), task({ id: 't2', title: 'Call', start: '07:00', end: '07:15' })], MON, MON)
    expect(items.map(i => i.title)).toEqual(['Call', 'School', 'Tidy', 'Renew passport'])
  })
  it('never carries unfinished blocks over, but does carry to-dos', () => {
    const items = dayItems([block()], [], [task()], TUE, TUE)
    expect(items.map(i => [i.title, i.from])).toEqual([['Renew passport', MON]])
  })
  it('applies one-day changes to that day only', () => {
    const logs = [log({ status: 'done', overrides: { title: 'Exam', start: '09:00' } })]
    expect(dayItems([block()], logs, [], MON, MON)[0]).toMatchObject({ title: 'Exam', start: '09:00', end: '14:30', done: true })
    expect(dayItems([block()], logs, [], '2026-12-28', MON)[0]).toMatchObject({ title: 'School', start: '08:00', done: false })
  })
  it('finds now and next, across midnight too', () => {
    const items = dayItems([block(), block({ id: 'n', title: 'Sleep', start: '22:00', end: '06:00' })], [], [], MON, MON)
    expect(nowAndNext(items, 9 * 60)).toEqual({ now: 'block:b1', next: 'block:n' })
    expect(nowAndNext(items, 23 * 60)).toEqual({ now: 'block:n', next: null })
  })
})

describe('changing the template', () => {
  let n = 0
  const id = () => `new${n++}`
  const draft = (o: Partial<Draft> = {}): Draft => ({ weekday: 1, title: 'School', start: '08:00', end: '14:30', ...o })
  const apply = (old: ScheduleBlock[], c: ReturnType<typeof planTemplateChange>) => {
    const m = new Map(old.map(b => [b.id, b]))
    c.put.forEach(b => m.set(b.id, b))
    c.remove.forEach(x => m.delete(x))
    return [...m.values()]
  }
  it('leaves the past alone when a time changes', () => {
    const c = planTemplateChange([block()], [draft({ start: '09:00' })], MON, id)
    const after = apply([block()], c)
    const past = '2026-12-14'
    expect(after.filter(b => isActiveOn(b, past))).toMatchObject([{ id: 'b1', start: '08:00' }])
    expect(after.filter(b => isActiveOn(b, MON))).toMatchObject([{ start: '09:00' }])
    expect(c.moveLogs).toHaveLength(1)
  })
  it('closes removed blocks and forgets ones that only started today', () => {
    const c = planTemplateChange([block(), block({ id: 'fresh', title: 'X', activeFrom: MON })], [], MON, id)
    expect(c.put).toMatchObject([{ id: 'b1', activeTo: '2026-12-20' }])
    expect(c.remove).toEqual(['fresh'])
  })
  it('changes nothing when nothing changed', () => {
    expect(planTemplateChange([block()], [draft()], MON, id)).toEqual({ put: [], remove: [], moveLogs: [], dropLogs: [] })
  })
  it('edits in place when the block only started today', () => {
    const b = block({ activeFrom: MON })
    expect(planTemplateChange([b], [draft({ fromId: 'b1', title: 'Class' })], MON, id).put).toEqual([{ ...b, title: 'Class' }])
  })
})

describe('streaks', () => {
  const run = (n: number, from = '2026-12-01') => Array.from({ length: n }, (_, i) => addDays(from, i))
  it('does not count today as missed', () => {
    expect(computeStreak(run(3), '2026-12-04')).toMatchObject({ current: 3, activeToday: false })
    expect(computeStreak(run(3), '2026-12-05')).toMatchObject({ current: 0, best: 3 })
  })
  it('earns a saved day every 7 and spends it on a miss', () => {
    expect(computeStreak(run(7), '2026-12-07').saved).toBe(1)
    expect(computeStreak([...run(7), '2026-12-09'], '2026-12-09')).toMatchObject({ current: 8, saved: 0, usedOn: ['2026-12-08'] })
    expect(computeStreak([...run(7), '2026-12-10'], '2026-12-10').current).toBe(1)
  })
  it('is calm when empty', () => expect(computeStreak([], TUE)).toMatchObject({ current: 0, saved: 0 }))
})

it('levels rise at the documented totals', () => {
  expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 250, 450])
  expect(levelFor(99).level).toBe(1)
  expect(levelFor(100)).toMatchObject({ level: 2, into: 0, size: 150 })
})
it('has at least 30 trophies with unique ids', () => {
  expect(TROPHIES.length).toBeGreaterThanOrEqual(30)
  expect(new Set(TROPHIES.map(t => t.id)).size).toBe(TROPHIES.length)
})

describe('quick capture', () => {
  const c = (s: string) => capture(s, TUE, 600)
  it('files the four examples', () => {
    const r = c('dentist friday 3pm, groceries $42\nrenew passport, drank 2 glasses of water')
    expect(r).toMatchObject([
      { to: 'event', title: 'dentist', date: '2026-12-25', start: '15:00', end: '16:00' },
      { to: 'expense', title: 'groceries', amount: 42, currency: 'USD', category: 'Groceries' },
      { to: 'task', title: 'renew passport', date: TUE },
      { to: 'water', glasses: 2 },
    ])
  })
  it.each([['lunch ₹1,250.50', 1250.5, 'INR'], ['12€ train', 12, 'EUR'], ['spent £3 on coffee', 3, 'GBP']])('%s', (s, amount, currency) =>
    expect(c(s)).toMatchObject([{ to: 'expense', amount, currency }]))
  it('reads dates and ranges', () => {
    expect(c('dinner with Ana tomorrow 7-9pm')[0]).toMatchObject({ title: 'dinner with Ana', date: '2026-12-23', start: '19:00', end: '21:00' })
    expect(c('flight 3 jan 06:40')[0]).toMatchObject({ to: 'event', date: '2027-01-03', start: '06:40' })
    expect(c('pay fees friday')[0]).toMatchObject({ to: 'task', date: '2026-12-25', title: 'pay fees' })
    expect(c('call Sam 9am')[0]).toMatchObject({ date: '2026-12-23' })
    expect(c('gym tuesday 6pm')[0]).toMatchObject({ date: '2026-12-29' })
  })
  it('leaves ordinary words alone', () => {
    expect(c('water the plants')[0]).toMatchObject({ to: 'task', title: 'water the plants' })
    expect(c('buy sunflowers')[0]).toMatchObject({ to: 'task', title: 'buy sunflowers' })
    expect(c('a glass of water')[0]).toMatchObject({ to: 'water', glasses: 1 })
  })
})

describe('calendar', () => {
  const ev = (o: Partial<CalEvent>): CalEvent => ({ id: 'e', title: 'E', date: MON, start: '09:00', end: '10:00', color: 'sky', repeat: 'none', until: null, except: [], ...o })
  it('repeats', () => {
    expect(occursOn(ev({ repeat: 'weekly' }), '2026-12-28')).toBe(true)
    expect(occursOn(ev({ repeat: 'weekly', except: ['2026-12-28'] }), '2026-12-28')).toBe(false)
    expect(occursOn(ev({ repeat: 'weekdays' }), '2026-12-26')).toBe(false)
    expect(occursOn(ev({ repeat: 'monthly' }), '2027-01-21')).toBe(true)
    expect(occursOn(ev({ repeat: 'daily', until: TUE }), '2026-12-23')).toBe(false)
  })
  it('lays out overlaps side by side', () => {
    expect(layout([boxOf('09:00', '10:00'), boxOf('09:30', '10:30'), boxOf('11:00', '12:00')]))
      .toEqual([{ col: 0, cols: 2 }, { col: 1, cols: 2 }, { col: 0, cols: 1 }])
  })
  it('finds the next free gap', () => {
    expect(nextGap([boxOf('09:00', '10:00'), boxOf('10:15', '11:00')], 9 * 60, 30)).toBe('11:00')
    expect(nextGap([], 600, 30)).toBe('10:00')
    expect(nextGap([boxOf('09:00', '23:50')], 600, 30)).toBeNull()
  })
})

describe('habits and goals', () => {
  const h = (o: Partial<Habit> = {}): Habit => ({
    id: 'h', title: 'Read', icon: 'book', tint: 'sky', species: 'daisy', type: 'count', target: 20, unit: 'pages', area: 'mind',
    link: null, order: 0, createdOn: '2026-12-01', archived: false, ...o,
  })
  const l = (date: string, value: number, done: boolean): HabitLog => ({ id: `h|${date}`, habitId: 'h', date, value, done })
  it('describes progress', () => {
    expect(habitState(h(), [l(TUE, 8, false)], TUE, 1)).toMatchObject({ text: '8 / 20 pages', ratio: 0.4, bloomed: false })
    expect(habitState(h({ type: 'weekly', target: 2 }), [l(MON, 1, true)], TUE, 1)).toMatchObject({ text: '1 / 2 this week', bloomed: false })
  })
  it('balances areas', () => {
    expect(balance([h({ createdOn: MON })], [l(TUE, 20, true)], TUE)).toEqual({ body: null, mind: 0.5, life: null })
  })
  it('counts a linked habit from the day the goal was made', () => {
    const g = { id: 'g', title: '', category: '', month: null, why: '', kind: 'number' as const, target: 100, current: 5, unit: '', steps: [], habitId: 'h', achievedOn: null, createdOn: MON, order: 0 }
    const n = goalCurrent(g, [h()], [l('2026-12-10', 50, true), l(TUE, 20, true)])
    expect(n).toBe(25)
    expect(goalRatio(g, n)).toBe(0.25)
  })
})

it('money: default currency and totals', () => {
  expect([currencyFor('en-IN'), currencyFor('de-DE'), currencyFor('en')]).toEqual(['INR', 'EUR', 'USD'])
  const e = { id: '', date: MON, title: '', category: 'Coffee', noSpend: false, createdAt: 0 }
  expect(summarise([{ ...e, amount: 3.1, currency: 'EUR' }, { ...e, amount: 1.2, currency: 'EUR' }, { ...e, amount: 9, currency: 'USD' }], 'EUR'))
    .toEqual({ spent: 4.3, byCategory: [['Coffee', 4.3]], other: 1 })
})
