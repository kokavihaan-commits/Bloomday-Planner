import { useEffect, useMemo } from 'react'
import type { ISODate } from './types'
import { computeStreak } from '../lib/streak'
import { earned, TROPHIES, type TrophyStats } from '../lib/trophies'
import { useClock } from '../state/clock'
import { toast } from '../state/ui'
import { useProgress, useTable } from './hooks'
import { unlockTrophies } from './repo'

export const useTrophyStats = (): TrophyStats => {
  const { streak, level } = useProgress()
  const today = useClock(s => s.today)
  const habits = useTable('habits')
  const logs = useTable('habitLog')
  const tasks = useTable('tasks')
  const blockLogs = useTable('scheduleLog')
  const three = useTable('topThree')
  const events = useTable('events')
  const journal = useTable('journal')
  const books = useTable('books')
  const reading = useTable('readingLog')
  const expenses = useTable('expenses')
  const goals = useTable('goals')
  const vision = useTable('visionCards')
  const notes = useTable('notes')
  const resets = useTable('weeklyResets')
  const sleep = useTable('sleep')
  const breathe = useTable('breathe')
  return useMemo(() => {
    const done = logs.filter(l => l.done)
    const byDate = new Map<ISODate, Set<string>>()
    for (const l of done) byDate.set(l.date, (byDate.get(l.date) ?? new Set()).add(l.habitId))
    const daily = habits.filter(h => h.type !== 'weekly' && !h.archived)
    const full = [...byDate].filter(([d, ids]) => {
      const due = daily.filter(h => h.createdOn <= d)
      return due.length > 0 && due.every(h => ids.has(h.id))
    }).length
    const doneKeys = new Set([...tasks.filter(t => t.done).map(t => `task:${t.id}`)])
    const doneBlocks = blockLogs.filter(l => l.status === 'done')
    const blockIds = new Set(doneBlocks.map(l => l.id))
    const water = habits.find(h => h.link === 'water')
    const sum = (list: number[]): number => list.reduce((a, b) => a + b, 0)
    return {
      streak: streak.best, activeDays: streak.total, level: level.level,
      bestHabit: Math.max(0, ...habits.map(h => computeStreak(done.filter(l => l.habitId === h.id).map(l => l.date), today).best)),
      habitsDone: done.length, fullBloomDays: full, water: sum(logs.filter(l => l.habitId === water?.id).map(l => l.value)),
      tasks: doneKeys.size, blocks: doneBlocks.length,
      topThreeDays: three.filter(t => t.keys.length === 3 && t.keys.every(k => doneKeys.has(k) || blockIds.has(`${k.replace('block:', '')}|${t.date}`))).length,
      events: events.length, claimed: tasks.filter(t => t.claimed).length,
      journal: journal.filter(j => j.diary.trim()).length, moods: journal.filter(j => j.mood !== null).length, good: sum(journal.map(j => j.good.filter(g => g.trim()).length)),
      books: books.filter(b => b.finishedOn).length, pages: sum(reading.map(r => r.pages)),
      noSpend: expenses.filter(e => e.noSpend).length, expenses: expenses.filter(e => !e.noSpend).length,
      goalsSet: goals.length, goalsDone: goals.filter(g => g.achievedOn).length, steps: sum(goals.map(g => g.steps.filter(s => s.done).length)),
      vision: vision.length, notes: notes.length, resets: resets.filter(r => r.finished).length, sleep: sleep.length, breathe: sum(breathe.map(b => b.minutes)),
    }
  }, [streak, level, today, habits, logs, tasks, blockLogs, three, events, journal, books, reading, expenses, goals, vision, notes, resets, sleep, breathe])
}

/** Unlocks trophies as they are earned. Waits a moment so a bulk change (import, delete) settles first. */
export const TrophyWatcher = (): null => {
  const stats = useTrophyStats()
  const have = useTable('trophies')
  const today = useClock(s => s.today)
  useEffect(() => {
    const t = window.setTimeout(() => {
      const owned = new Set(have.map(x => x.id))
      const fresh = earned(stats).filter(id => !owned.has(id))
      if (!fresh.length) return
      void unlockTrophies(fresh, today)
      const first = TROPHIES.find(x => x.id === fresh[0])!
      toast(fresh.length === 1 ? `Trophy: ${first.name}` : `${fresh.length} new trophies, including ${first.name}`)
    }, 700)
    return () => window.clearTimeout(t)
  }, [stats, have, today])
  return null
}
