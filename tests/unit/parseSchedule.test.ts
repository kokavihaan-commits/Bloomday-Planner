import { describe, expect, it } from 'vitest'
import { parseSchedule, serialiseDay, serialiseWeek, type ParsedBlock } from '../../src/lib/parseSchedule'
import type { Weekday } from '../../src/data/types'

const day = (text: string, d: Weekday = 1): ParsedBlock[] => parseSchedule(text).blocks.filter(b => b.weekday === d)
const times = (text: string, d: Weekday = 1) => day(text, d).map(b => [b.start, b.end, b.title])
const one = (line: string) => day(`Monday\n${line}`)[0]!

const SAMPLE = `Mon-Fri
6:30am Wake up
8-2:30 School
4 to 5pm Homework
9:30pm Read

Saturday:
10am - 12pm Football
Clean room

Sunday: rest day`

describe('the required sample', () => {
  const r = parseSchedule(SAMPLE)
  it('gives 23 items and nothing to check', () => {
    expect(r.blocks).toHaveLength(23)
    expect(r.blocks.filter(b => b.check)).toEqual([])
    expect(r.needsDays).toBe(false)
  })
  it('gives four blocks on each weekday', () => {
    for (const d of [1, 2, 3, 4, 5] as Weekday[]) {
      const b = r.blocks.filter(x => x.weekday === d)
      expect(b.map(x => [x.start, x.end, x.title, x.guessed])).toEqual([
        ['06:30', '07:30', 'Wake up', false],
        ['08:00', '14:30', 'School', true],
        ['16:00', '17:00', 'Homework', false],
        ['21:30', '22:30', 'Read', false],
      ])
    }
  })
  it('handles the weekend', () => {
    expect(times(SAMPLE, 6)).toEqual([['10:00', '12:00', 'Football'], [null, null, 'Clean room']])
    expect(times(SAMPLE, 0)).toEqual([[null, null, 'rest day']])
  })
})

describe('day headings', () => {
  const days = (h: string) => parseSchedule(`${h}\n9am Thing`).blocks.map(b => b.weekday).sort()
  it.each<[string, number[]]>([
    ['monday', [1]], ['MONDAY:', [1]], ['Tues', [2]], ['thurs:', [4]], ['Mon-Fri', [1, 2, 3, 4, 5]],
    ['Mon – Wed:', [1, 2, 3]], ['mon to thu', [1, 2, 3, 4]], ['Mon, Wed, Fri', [1, 3, 5]], ['Mon & Wed', [1, 3]],
    ['Tue/Thu', [2, 4]], ['Weekdays', [1, 2, 3, 4, 5]], ['weekends:', [0, 6]], ['Every day', [0, 1, 2, 3, 4, 5, 6]],
    ['Fri-Mon', [0, 1, 5, 6]], ['**Friday**', [5]], ['## Sunday', [0]],
  ])('%s', (h, want) => expect(days(h)).toEqual(want))

  it('takes content on the heading line, with or without a colon', () => {
    expect(times('Monday: 6am Gym')).toEqual([['06:00', '07:00', 'Gym']])
    expect(times('Mon 6am Gym')).toEqual([['06:00', '07:00', 'Gym']])
    expect(times('Monday: 6am Gym, 8am Work')).toEqual([['06:00', '07:00', 'Gym'], ['08:00', '09:00', 'Work']])
  })
  it('later headings add to a day', () => {
    expect(times('Weekdays\n9am Work\nMonday\n6pm Choir')).toEqual([['09:00', '10:00', 'Work'], ['18:00', '19:00', 'Choir']])
  })
  it('does not mistake titles for headings', () => {
    expect(times('Monday\n9am Monday review\nMondays with Mum lunch 1pm')[0]).toEqual(['09:00', '10:00', 'Monday review'])
    expect(times('Monday\nDaily standup')).toEqual([[null, null, 'Daily standup']])
    expect(times('Monday\nSunscreen')).toEqual([[null, null, 'Sunscreen']])
  })
  it('flags heading-line content it is unsure about', () => {
    const b = parseSchedule('Sun cream shopping').blocks
    expect(b).toHaveLength(1)
    expect(b[0]!.check).toBeTruthy()
  })
})

describe('times', () => {
  it.each<[string, string, string | null, string]>([
    ['6:30am Run', '06:30', '07:30', 'Run'],
    ['6.30 am Run', '06:30', '07:30', 'Run'],
    ['6 pm Run', '18:00', '19:00', 'Run'],
    ['6 p.m. Run', '18:00', '19:00', 'Run'],
    ['18:30 Run', '18:30', '19:30', 'Run'],
    ['6-7am Run', '06:00', '07:00', 'Run'],
    ['6:30 to 7:30 pm Run', '18:30', '19:30', 'Run'],
    ['6:30–7:30pm Run', '18:30', '19:30', 'Run'],
    ['11-1pm Run', '11:00', '13:00', 'Run'],
    ['9-5pm Run', '09:00', '17:00', 'Run'],
    ['11am-1 Run', '11:00', '13:00', 'Run'],
    ['12-1pm Run', '12:00', '13:00', 'Run'],
    ['12am-1am Run', '00:00', '01:00', 'Run'],
    ['Run 6-7am', '06:00', '07:00', 'Run'],
    ['Run (6pm)', '18:00', '19:00', 'Run'],
    ['Run at 6pm', '18:00', '19:00', 'Run'],
    ['Run - 18:00', '18:00', '19:00', 'Run'],
    ['6pm: Run', '18:00', '19:00', 'Run'],
    ['13:00-15:00 Run', '13:00', '15:00', 'Run'],
  ])('%s', (line, s, e, title) => {
    const b = one(line)
    expect([b.start, b.end, b.title, b.guessed, b.check]).toEqual([s, e, title, false, null])
  })
  it('crosses midnight and belongs to the day it starts', () => {
    expect(times('Monday\n10pm-6am Sleep')).toEqual([['22:00', '06:00', 'Sleep']])
    expect(times('Monday\n10-2am Party')).toEqual([['22:00', '02:00', 'Party']])
    expect(times('Monday\n11:30pm Read')).toEqual([['23:30', '00:30', 'Read']])
  })
  it('guesses from the order of the day when there is no am/pm', () => {
    const b = day('Monday\n6:30 Wake\n9:00 Work\n12:30 Lunch\n3:15 Walk\n7:00 Dinner\n10:30 Bed')
    expect(b.map(x => x.start)).toEqual(['06:30', '09:00', '12:30', '15:15', '19:00', '22:30'])
    expect(b.every(x => x.guessed)).toBe(true)
  })
  it('uses the first-line rule', () => {
    expect([one('5:00 A').start, one('11:00 A').start, one('12:00 A').start, one('1:00 A').start, one('4:30 A').start])
      .toEqual(['05:00', '11:00', '12:00', '13:00', '16:30'])
  })
  it('flags a guess that cannot follow the previous line', () => {
    const b = day('Monday\n10pm Read\n9:00 Work')
    expect(b[1]!.start).toBe('09:00')
    expect(b[1]!.check).toBeTruthy()
  })
  it('ends at the next start or after an hour, whichever is sooner', () => {
    expect(times('Monday\n9am A\n9:20am B')).toEqual([['09:00', '09:20', 'A'], ['09:20', '10:20', 'B']])
  })
})

describe('never drops a line', () => {
  it('keeps lines with no time as Anytime', () => expect(times('Monday\nCall Mum')).toEqual([[null, null, 'Call Mum']]))
  it('does not read quantities as times', () => {
    for (const t of ['Run 5-6 km', '20 pages', 'Read pages 5-10', '3-4 sets of squats', 'Walk 3.50 km']) {
      expect(one(t)).toMatchObject({ start: null, title: t })
    }
  })
  it('flags what it cannot read', () => {
    for (const t of ['25:00 Mystery', '9am', 'Chapter 7', '7 Wake up', 'Drop kids 8am then pickup 3pm', '-----']) {
      const r = parseSchedule(`Monday\n${t}`)
      expect(r.blocks, t).toHaveLength(1)
      expect(r.blocks[0]!.check, t).toBeTruthy()
    }
  })
  it('keeps lines that come before the first heading, without a day', () => {
    const r = parseSchedule('7am Stretch\nMonday\n8am Work')
    expect(r.blocks.find(b => b.title === 'Stretch')).toMatchObject({ weekday: null })
    expect(r.blocks.find(b => b.title === 'Stretch')!.check).toBeTruthy()
  })
  it('asks for days when there are none, then applies them', () => {
    expect(parseSchedule('7am Stretch\n8am Work').needsDays).toBe(true)
    const r = parseSchedule('7am Stretch\n8am Work', { days: [1, 3] })
    expect(r.needsDays).toBe(false)
    expect(r.blocks.map(b => b.weekday)).toEqual([1, 1, 3, 3])
  })
  it('strips bullets, numbers and checkboxes but keeps emoji', () => {
    expect(day('Monday\n- 7am Run\n* [ ] 8am Eat\n1. 9am Work\n☐ Tidy\n• 🏃 Jog').map(b => b.title))
      .toEqual(['Run', 'Eat', 'Work', 'Tidy', '🏃 Jog'])
  })
  it('flags overlaps but keeps both', () => {
    const b = day('Monday\n9am-11am A\n10am-12pm B')
    expect(b.map(x => x.overlap)).toEqual([true, true])
    expect(day('Monday\n9am-10am A\n10am-12pm B').map(x => x.overlap)).toEqual([false, false])
  })
  it('in a single day, treats another day name as something to check', () => {
    const r = parseSchedule('8am Work\nTuesday\n9am Gym', { days: [1], single: true })
    expect(r.blocks.every(b => b.weekday === 1)).toBe(true)
    expect(r.blocks.find(b => b.title === 'Tuesday')!.check).toBeTruthy()
  })
})

it('serialised days parse back to the same blocks', () => {
  const blocks = day(SAMPLE)
  const again = parseSchedule(serialiseDay(blocks), { days: [1], single: true }).blocks
  expect(again.map(b => [b.start, b.end, b.title])).toEqual(blocks.map(b => [b.start, b.end, b.title]))
  expect(again.some(b => b.guessed)).toBe(false)
})

it('a whole week survives the trip to text and back, grouped where days match', () => {
  const blocks = parseSchedule(SAMPLE).blocks
  const text = serialiseWeek(blocks)
  expect(text.startsWith('Monday-Friday\n6:30am-7:30am Wake up')).toBe(true)
  const key = (l: ParsedBlock[]) => l.map(b => [b.weekday, b.start, b.end, b.title].join()).sort()
  expect(key(parseSchedule(text).blocks)).toEqual(key(blocks))
})
