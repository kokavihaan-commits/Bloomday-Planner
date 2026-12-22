import { liveQuery, type Subscription } from 'dexie'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { computeStreak, type Streak } from '../lib/streak'
import { dayItems, type DayItem } from '../lib/schedule'
import { levelFor, type Level } from '../lib/xp'
import { useClock } from '../state/clock'
import { DATA_TABLES, db, type DataTable } from './db'
import { getImage } from './repo'
import type * as T from './types'

interface Rows {
  profile: T.Profile; settings: T.Settings; scheduleBlocks: T.ScheduleBlock; scheduleLog: T.ScheduleLog; tasks: T.Task
  topThree: T.TopThree; habits: T.Habit; habitLog: T.HabitLog; events: T.CalEvent; goals: T.Goal; boardCards: T.BoardCard
  journal: T.JournalDay; sleep: T.SleepNight; breathe: T.BreatheSession; books: T.Book; readingLog: T.ReadingLog
  expenses: T.Expense; quickBuys: T.QuickBuy; visionCards: T.VisionCard; notes: T.Note; weeklyResets: T.WeeklyReset
  xpEvents: T.XpEvent; trophies: T.TrophyRow; kv: T.KV
}
type Name = keyof Rows
const NAMES = [...DATA_TABLES.filter((t): t is Exclude<DataTable, 'images'> => t !== 'images'), 'kv'] as Name[]

/** One live query per table, shared by every component; a component re-renders only when its tables change. */
const snapshot = new Map<Name, unknown[]>()
const listeners = new Map<Name, Set<() => void>>(NAMES.map(n => [n, new Set()]))
let started: Promise<void> | null = null
const subs: Subscription[] = []

export const startLiveData = (): Promise<void> =>
  (started ??= Promise.all(
    NAMES.map(n => new Promise<void>((ok, fail) => {
      subs.push(liveQuery(() => db.table(n).toArray()).subscribe({
        next: rows => {
          snapshot.set(n, rows)
          listeners.get(n)!.forEach(f => f())
          ok()
        },
        error: fail,
      }))
    })),
  ).then(() => undefined))

const EMPTY: never[] = []
export const useTable = <N extends Name>(name: N): Rows[N][] =>
  useSyncExternalStore(
    f => {
      listeners.get(name)!.add(f)
      return () => listeners.get(name)!.delete(f)
    },
    () => (snapshot.get(name) ?? EMPTY) as Rows[N][],
  )

export const useProfile = (): T.Profile => useTable('profile')[0]!
export const useSettings = (): T.Settings => useTable('settings')[0]!
export const useHabits = (): T.Habit[] => {
  const all = useTable('habits')
  return useMemo(() => all.filter(h => !h.archived).sort((a, b) => a.order - b.order), [all])
}
export const useDay = (date: T.ISODate): DayItem[] => {
  const blocks = useTable('scheduleBlocks')
  const logs = useTable('scheduleLog')
  const tasks = useTable('tasks')
  const today = useClock(s => s.today)
  return useMemo(() => dayItems(blocks, logs, tasks, date, today), [blocks, logs, tasks, date, today])
}
export interface Progress { xp: number; today: number; level: Level; streak: Streak }
export const useProgress = (): Progress => {
  const events = useTable('xpEvents')
  const today = useClock(s => s.today)
  return useMemo(() => {
    const xp = events.reduce((n, e) => n + e.amount, 0)
    return {
      xp, level: levelFor(xp), streak: computeStreak(events.map(e => e.date), today),
      today: events.reduce((n, e) => n + (e.date === today ? e.amount : 0), 0),
    }
  }, [events, today])
}
export const useTimer = (): T.RunningTimer | null =>
  (useTable('kv').find(k => k.key === 'timer')?.value as T.RunningTimer | undefined) ?? null

export const useImage = (id: string | null): string | null => {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let made: string | null = null
    let live = true
    setUrl(null)
    if (id) void getImage(id).then(b => {
      if (!b || !live) return
      made = URL.createObjectURL(b)
      setUrl(made)
    })
    return () => {
      live = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [id])
  return url
}
