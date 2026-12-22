import type { Area, Goal, Habit, HabitLog, ISODate } from '../data/types'
import { addDays, range, weekDates } from './dates'
import { computeStreak } from './streak'

export const habitLogId = (habitId: string, date: ISODate): string => `${habitId}|${date}`
export const meets = (h: Pick<Habit, 'type' | 'target'>, value: number): boolean =>
  h.type === 'count' || h.type === 'duration' ? value >= h.target : value >= 1

export interface HabitState { value: number; ratio: number; done: boolean; bloomed: boolean; text: string; streak: number }

export const habitState = (h: Habit, logs: HabitLog[], date: ISODate, weekStart: 0 | 1): HabitState => {
  const mine = logs.filter(l => l.habitId === h.id)
  const log = mine.find(l => l.date === date)
  const value = log?.value ?? 0
  const done = log?.done ?? false
  const streak = computeStreak(mine.filter(l => l.done).map(l => l.date), date).current
  if (h.type === 'weekly') {
    const week = new Set(weekDates(date, weekStart))
    const n = mine.filter(l => l.done && week.has(l.date)).length
    return { value, done, bloomed: done || n >= h.target, ratio: Math.min(1, n / h.target), streak, text: `${n} / ${h.target} this week` }
  }
  if (h.type === 'yesno') return { value, done, bloomed: done, ratio: done ? 1 : 0, streak, text: done ? 'Done' : 'Not yet' }
  const shown = h.type === 'duration' ? Math.floor(value) : Math.round(value * 10) / 10
  return {
    value, done, bloomed: done, ratio: Math.min(1, value / h.target), streak,
    text: `${shown} / ${h.target} ${h.type === 'duration' ? 'min' : h.unit}`.trim(),
  }
}

/** Share of the last seven days' habits done, per life area. Null when an area has no habits. */
export const balance = (habits: Habit[], logs: HabitLog[], today: ISODate): Record<Area, number | null> => {
  const done = new Set(logs.filter(l => l.done).map(l => l.id))
  const one = (area: Area): number | null => {
    let want = 0
    let got = 0
    for (const h of habits.filter(x => x.area === area && !x.archived)) {
      const from = h.createdOn > addDays(today, -6) ? h.createdOn : addDays(today, -6)
      const days = range(from, today)
      const n = days.filter(d => done.has(habitLogId(h.id, d))).length
      const goal = h.type === 'weekly' ? Math.min(h.target, days.length) : days.length
      want += goal
      got += Math.min(n, goal)
    }
    return want ? got / want : null
  }
  return { body: one('body'), mind: one('mind'), life: one('life') }
}

export const goalCurrent = (g: Goal, habits: Habit[], logs: HabitLog[]): number => {
  const h = g.habitId ? habits.find(x => x.id === g.habitId) : undefined
  if (!h) return g.current
  const mine = logs.filter(l => l.habitId === h.id && l.date >= g.createdOn)
  const measured = h.type === 'count' || h.type === 'duration'
  return g.current + mine.reduce((n, l) => n + (measured ? Math.floor(l.value) : l.done ? 1 : 0), 0)
}
export const goalRatio = (g: Goal, current: number): number => {
  if (g.achievedOn) return 1
  if (g.kind === 'steps') return g.steps.length ? g.steps.filter(s => s.done).length / g.steps.length : 0
  return g.target > 0 ? Math.min(1, current / g.target) : 0
}
