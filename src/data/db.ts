import Dexie, { type EntityTable, type Table } from 'dexie'
import type * as T from './types'

export interface OutboxRow { key: string; table: string; id: string; at: number; deleted: boolean }

export class PlannerDB extends Dexie {
  profile!: EntityTable<T.Profile, 'id'>
  settings!: EntityTable<T.Settings, 'id'>
  kv!: EntityTable<T.KV, 'key'>
  scheduleBlocks!: EntityTable<T.ScheduleBlock, 'id'>
  scheduleLog!: EntityTable<T.ScheduleLog, 'id'>
  tasks!: EntityTable<T.Task, 'id'>
  topThree!: EntityTable<T.TopThree, 'date'>
  habits!: EntityTable<T.Habit, 'id'>
  habitLog!: EntityTable<T.HabitLog, 'id'>
  events!: EntityTable<T.CalEvent, 'id'>
  goals!: EntityTable<T.Goal, 'id'>
  boardCards!: EntityTable<T.BoardCard, 'id'>
  journal!: EntityTable<T.JournalDay, 'date'>
  sleep!: EntityTable<T.SleepNight, 'date'>
  breathe!: EntityTable<T.BreatheSession, 'id'>
  books!: EntityTable<T.Book, 'id'>
  readingLog!: EntityTable<T.ReadingLog, 'id'>
  expenses!: EntityTable<T.Expense, 'id'>
  quickBuys!: EntityTable<T.QuickBuy, 'id'>
  visionCards!: EntityTable<T.VisionCard, 'id'>
  images!: EntityTable<T.ImageRow, 'id'>
  notes!: EntityTable<T.Note, 'id'>
  weeklyResets!: EntityTable<T.WeeklyReset, 'week'>
  xpEvents!: EntityTable<T.XpEvent, 'id'>
  trophies!: EntityTable<T.TrophyRow, 'id'>
  outbox!: EntityTable<OutboxRow, 'key'>

  constructor(name = 'bloomday') {
    super(name)
    // Never edit a shipped version: add .version(2) with an upgrade instead.
    this.version(1).stores({
      profile: 'id',
      settings: 'id',
      kv: 'key',
      scheduleBlocks: 'id, weekday',
      scheduleLog: 'id, blockId, date',
      tasks: 'id, due, doneOn',
      topThree: 'date',
      habits: 'id, order',
      habitLog: 'id, habitId, date',
      events: 'id, date',
      goals: 'id, order',
      boardCards: 'id, order',
      journal: 'date',
      sleep: 'date',
      breathe: 'id, date',
      books: 'id',
      readingLog: 'id, bookId, date',
      expenses: 'id, date',
      quickBuys: 'id',
      visionCards: 'id',
      images: 'id',
      notes: 'id',
      weeklyResets: 'week',
      xpEvents: 'id, date',
      trophies: 'id',
      outbox: 'key',
    })
  }
}

export const db = new PlannerDB()

/** Tables that belong to the person: exported, imported, wiped and synced. */
export const DATA_TABLES = [
  'profile', 'settings', 'scheduleBlocks', 'scheduleLog', 'tasks', 'topThree', 'habits', 'habitLog',
  'events', 'goals', 'boardCards', 'journal', 'sleep', 'breathe', 'books', 'readingLog', 'expenses',
  'quickBuys', 'visionCards', 'images', 'notes', 'weeklyResets', 'xpEvents', 'trophies',
] as const
export type DataTable = (typeof DATA_TABLES)[number]
export const tableOf = (name: DataTable): Table<Record<string, unknown>, string> =>
  db.table(name) as unknown as Table<Record<string, unknown>, string>
