import type { ISODate } from '../data/types'
import { addDays } from './dates'

export interface Streak {
  current: number
  best: number
  saved: number
  usedOn: ISODate[]
  activeToday: boolean
  total: number
}

/**
 * Forgiving streaks: every 7 active days earns one saved day off, and a missed
 * day spends one automatically. Today never counts as missed until it is over.
 */
export const computeStreak = (active: Iterable<ISODate>, today: ISODate): Streak => {
  const set = new Set([...active].filter(d => d <= today))
  const s: Streak = { current: 0, best: 0, saved: 0, usedOn: [], activeToday: set.has(today), total: set.size }
  const first = [...set].sort()[0]
  if (!first) return s
  let earning = 0
  for (let d = first; d <= today; d = addDays(d, 1)) {
    if (set.has(d)) {
      s.current++
      s.best = Math.max(s.best, s.current)
      if (++earning === 7) {
        s.saved++
        earning = 0
      }
    } else if (d !== today) {
      if (s.saved > 0) {
        s.saved--
        s.usedOn.push(d)
      } else {
        s.current = 0
        earning = 0
      }
    }
  }
  return s
}
