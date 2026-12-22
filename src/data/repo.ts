/** Every write in the app goes through here. Components never touch the database directly. */
import { hash, uid } from '../lib/id'
import { fromISO, toISO } from '../lib/dates'
import { goalCurrent, goalRatio, habitLogId, meets } from '../lib/habits'
import { logId, planTemplateChange, type Draft } from '../lib/schedule'
import { XP, type XpKind } from '../lib/xp'
import { DATA_TABLES, db, tableOf } from './db'
import { newProfile, newSettings, PRESETS, type HabitInput } from './defaults'
import type * as T from './types'

export const todayISO = (): T.ISODate => toISO(new Date())
type Patch<X> = Partial<Omit<X, 'id'>>

/* ---------- start-up ---------- */
export const ensureBasics = (): Promise<void> =>
  db.transaction('rw', db.profile, db.settings, async () => {
    if (!(await db.profile.get('me'))) await db.profile.add(newProfile())
    if (!(await db.settings.get('app'))) await db.settings.add(newSettings())
  })
export const saveProfile = (p: Patch<T.Profile>) => db.profile.update('me', p)
export const saveSettings = (p: Patch<T.Settings>) => db.settings.update('app', p)

/* ---------- XP ---------- */
/** Ids are built from the action, so undoing it removes exactly the XP it gave. */
const xp = async (id: string, kind: XpKind, date: T.ISODate, on: boolean): Promise<void> => {
  if (on) await db.xpEvents.put({ id, kind, date, amount: XP[kind] })
  else await db.xpEvents.delete(id)
}

/* ---------- weekly schedule ---------- */
export const saveTemplate = (drafts: Draft[], today = todayISO()): Promise<void> =>
  db.transaction('rw', db.scheduleBlocks, db.scheduleLog, db.xpEvents, db.topThree, async () => {
    const c = planTemplateChange(await db.scheduleBlocks.toArray(), drafts, today, uid)
    await db.scheduleBlocks.bulkPut(c.put)
    await db.scheduleBlocks.bulkDelete(c.remove)
    const recent = (await db.scheduleLog.where('date').aboveOrEqual(today).toArray())
    for (const { from, to } of c.moveLogs) {
      for (const l of recent.filter(x => x.blockId === from)) {
        await db.scheduleLog.delete(l.id)
        await db.scheduleLog.put({ ...l, id: logId(to, l.date), blockId: to })
        const old = await db.xpEvents.get(`block|${l.id}`)
        if (old) {
          await db.xpEvents.delete(old.id)
          await db.xpEvents.put({ ...old, id: `block|${logId(to, l.date)}` })
        }
      }
      const picks = await db.topThree.get(today)
      if (picks?.keys.includes(`block:${from}`)) {
        await db.topThree.put({ date: today, keys: picks.keys.map(k => (k === `block:${from}` ? `block:${to}` : k)) })
      }
    }
    for (const id of c.dropLogs) {
      for (const l of recent.filter(x => x.blockId === id)) {
        await db.scheduleLog.delete(l.id)
        await db.xpEvents.delete(`block|${l.id}`)
      }
    }
  })

const patchLog = async (blockId: string, date: T.ISODate, f: (l: T.ScheduleLog) => T.ScheduleLog): Promise<void> => {
  const id = logId(blockId, date)
  const l = f((await db.scheduleLog.get(id)) ?? { id, blockId, date, status: 'open', overrides: {} })
  await db.scheduleLog.put(l)
  await xp(`block|${id}`, 'block', date, l.status === 'done')
}
export const setBlockStatus = (blockId: string, date: T.ISODate, status: T.ScheduleLog['status']): Promise<void> =>
  db.transaction('rw', db.scheduleLog, db.xpEvents, () => patchLog(blockId, date, l => ({ ...l, status })))
export const changeBlockOnce = (blockId: string, date: T.ISODate, o: T.BlockOverrides): Promise<void> =>
  db.transaction('rw', db.scheduleLog, db.xpEvents, () => patchLog(blockId, date, l => ({ ...l, overrides: { ...l.overrides, ...o } })))

/** "Every Monday": from today on. Passing null removes the block from the template. */
export const changeBlockAlways = async (blockId: string, date: T.ISODate, o: T.BlockOverrides | null): Promise<void> => {
  const open = (await db.scheduleBlocks.toArray()).filter(b => b.activeTo === null).sort((a, b) => a.order - b.order)
  const drafts = open
    .filter(b => o !== null || b.id !== blockId)
    .map((b): Draft => ({ weekday: b.weekday, title: b.title, start: b.start, end: b.end, fromId: b.id, ...(b.id === blockId ? o : {}) }))
  if (date >= todayISO()) {
    await db.scheduleLog.where('id').equals(logId(blockId, date)).modify({ overrides: {} })
  }
  await saveTemplate(drafts)
}

/* ---------- to-dos ---------- */
export const addTask = async (t: Patch<T.Task> & { title: string }): Promise<string> => {
  const id = uid()
  await db.tasks.add({
    due: todayISO(), start: null, end: null, minutes: 30, done: false, doneOn: null, claimed: false, createdAt: Date.now(), ...t, id,
  })
  return id
}
export const updateTask = (id: string, p: Patch<T.Task>) => db.tasks.update(id, p)
export const setTaskDone = (id: string, done: boolean, date = todayISO()): Promise<void> =>
  db.transaction('rw', db.tasks, db.xpEvents, async () => {
    await db.tasks.update(id, { done, doneOn: done ? date : null })
    await xp(`task|${id}`, 'task', date, done)
  })
/** Removes a row and hands back a function that puts it back. */
const removable = <K extends 'tasks' | 'notes' | 'events' | 'expenses' | 'visionCards' | 'goals' | 'boardCards' | 'quickBuys'>(name: K) =>
  async (id: string): Promise<() => Promise<unknown>> => {
    const table = tableOf(name)
    const row = await table.get(id)
    const gained = await db.xpEvents.filter(e => e.id.startsWith(`${name === 'tasks' ? 'task' : name === 'goals' ? 'goal' : '-'}|${id}`)).toArray()
    await table.delete(id)
    await db.xpEvents.bulkDelete(gained.map(e => e.id))
    return async () => {
      if (row) await table.put(row)
      await db.xpEvents.bulkPut(gained)
    }
  }
export const deleteTask = removable('tasks')
export const deleteNote = removable('notes')
export const deleteEvent = removable('events')
export const deleteGoal = removable('goals')
export const deleteBoardCard = removable('boardCards')
export const deleteQuickBuy = removable('quickBuys')
export const deleteVision = removable('visionCards')

export const setItemDone = (key: string, date: T.ISODate, done: boolean): Promise<void> => {
  const [kind, id] = key.split(':') as ['block' | 'task', string]
  return kind === 'block' ? setBlockStatus(id, date, done ? 'done' : 'open') : setTaskDone(id, done)
}
export const setTopThree = (date: T.ISODate, keys: string[]) => db.topThree.put({ date, keys: keys.slice(0, 3) })

/* ---------- habits ---------- */
export const addHabit = async (h: HabitInput): Promise<string> => {
  const id = uid()
  const { title, icon, tint, species, type, target, unit, area, link } = h
  await db.habits.add({
    title, icon, tint, species, type, target, unit, area, link, id, order: await db.habits.count(), createdOn: todayISO(), archived: false,
  })
  return id
}
export const updateHabit = (id: string, p: Patch<T.Habit>): Promise<void> =>
  db.transaction('rw', db.habits, db.habitLog, db.xpEvents, db.goals, async () => {
    await db.habits.update(id, p)
    const log = await db.habitLog.get(habitLogId(id, todayISO()))
    if (log) await writeHabit(id, todayISO(), log.value) // a new target can change today, never earlier days
  })
export const deleteHabit = (id: string): Promise<void> =>
  db.transaction('rw', db.habits, db.habitLog, db.xpEvents, db.goals, async () => {
    const logs = await db.habitLog.where('habitId').equals(id).toArray()
    await db.xpEvents.bulkDelete(logs.map(l => `habit|${l.id}`))
    // Keep what a linked goal had already counted.
    const habits = await db.habits.toArray()
    for (const g of await db.goals.filter(x => x.habitId === id).toArray()) {
      await db.goals.update(g.id, { current: goalCurrent(g, habits, logs), habitId: null })
    }
    await db.habitLog.bulkDelete(logs.map(l => l.id))
    await db.habits.delete(id)
  })

const writeHabit = async (habitId: string, date: T.ISODate, value: number): Promise<void> => {
  const h = await db.habits.get(habitId)
  if (!h) return
  const id = habitLogId(habitId, date)
  const v = Math.max(0, Math.round(value * 100) / 100)
  const done = meets(h, v)
  if (v === 0) await db.habitLog.delete(id)
  else await db.habitLog.put({ id, habitId, date, value: v, done })
  await xp(`habit|${id}`, 'habit', date, done)
  for (const g of await db.goals.filter(x => x.habitId === habitId).toArray()) await checkGoal(g.id)
}
const habitTables = [db.habits, db.habitLog, db.xpEvents, db.goals]
export const setHabitValue = (habitId: string, date: T.ISODate, value: number): Promise<void> =>
  db.transaction('rw', habitTables, () => writeHabit(habitId, date, value))
export const addHabitValue = (habitId: string, date: T.ISODate, delta: number): Promise<void> =>
  db.transaction('rw', habitTables, async () => {
    const now = (await db.habitLog.get(habitLogId(habitId, date)))?.value ?? 0
    await writeHabit(habitId, date, now + delta)
  })
const linked = async (link: T.HabitLink): Promise<T.Habit | undefined> => (await db.habits.toArray()).find(h => h.link === link && !h.archived)
export const ensureHabit = async (link: Exclude<T.HabitLink, null>): Promise<string> =>
  (await linked(link))?.id ?? addHabit(PRESETS.find(p => p.link === link)!)
export const addWater = async (glasses: number, date = todayISO()): Promise<void> => addHabitValue(await ensureHabit('water'), date, glasses)

/* ---------- timer: kept in the database so a refresh does not lose it ---------- */
export const startTimer = async (h: T.Habit): Promise<void> => {
  await stopTimer()
  const date = todayISO()
  const base = (await db.habitLog.get(habitLogId(h.id, date)))?.value ?? 0
  const timer: T.RunningTimer = { habitId: h.id, date, startedAt: Date.now(), base, cap: base < h.target ? h.target : base + 180 }
  await db.kv.put({ key: 'timer', value: timer })
}
export const timerValue = (t: T.RunningTimer, now: number): number => Math.min(t.cap, t.base + Math.max(0, now - t.startedAt) / 60_000)
export const stopTimer = (): Promise<void> =>
  db.transaction('rw', [...habitTables, db.kv], async () => {
    const t = (await db.kv.get('timer'))?.value as T.RunningTimer | undefined
    if (!t) return
    await db.kv.delete('timer')
    await writeHabit(t.habitId, t.date, timerValue(t, Date.now()))
  })

/* ---------- events ---------- */
export const saveEvent = async (e: Omit<T.CalEvent, 'id'> & { id?: string }): Promise<string> => {
  const id = e.id ?? uid()
  await db.events.put({ ...e, id })
  return id
}
/** Turns one day of a repeating event into its own event, or just removes it. */
export const detachEvent = (id: string, date: T.ISODate, p: Patch<T.CalEvent> | null): Promise<void> =>
  db.transaction('rw', db.events, async () => {
    const e = await db.events.get(id)
    if (!e) return
    await db.events.update(id, { except: [...e.except, date] })
    if (p) await db.events.add({ ...e, date, ...p, id: uid(), repeat: 'none', until: null, except: [] })
  })

/* ---------- goals ---------- */
export const addGoal = async (g: Patch<T.Goal> & { title: string }): Promise<string> => {
  const id = uid()
  await db.goals.add({
    category: '', month: null, why: '', kind: 'steps', target: 0, current: 0, unit: '', steps: [], habitId: null, achievedOn: null,
    createdOn: todayISO(), order: Date.now(), ...g, id,
  })
  return id
}
const checkGoal = async (id: string): Promise<void> => {
  const g = await db.goals.get(id)
  if (!g) return
  const measurable = g.kind === 'steps' ? g.steps.length > 0 : g.target > 0
  if (!measurable) return
  const now = goalCurrent(g, await db.habits.toArray(), g.habitId ? await db.habitLog.where('habitId').equals(g.habitId).toArray() : [])
  const reached = goalRatio({ ...g, achievedOn: null }, now) >= 1
  if (reached !== (g.achievedOn !== null)) await markGoal(id, reached)
}
const markGoal = async (id: string, on: boolean): Promise<void> => {
  await db.goals.update(id, { achievedOn: on ? todayISO() : null })
  await xp(`goal|${id}`, 'goal', todayISO(), on)
}
export const setGoalAchieved = (id: string, on: boolean): Promise<void> => db.transaction('rw', habitTables, () => markGoal(id, on))
export const updateGoal = (id: string, p: Patch<T.Goal>): Promise<void> =>
  db.transaction('rw', habitTables, async () => {
    await db.goals.update(id, p)
    await checkGoal(id)
  })
export const toggleStep = (goalId: string, stepId: string): Promise<void> =>
  db.transaction('rw', habitTables, async () => {
    const g = await db.goals.get(goalId)
    if (!g) return
    const steps = g.steps.map(s => (s.id === stepId ? { ...s, done: !s.done } : s))
    await db.goals.update(goalId, { steps })
    await xp(`goal|${goalId}|${stepId}`, 'step', todayISO(), steps.find(s => s.id === stepId)!.done)
    await checkGoal(goalId)
  })
export const saveBoardCard = (c: Patch<T.BoardCard> & { text: string; id?: string }) =>
  db.boardCards.put({ tint: 'peach', order: Date.now(), ...c, id: c.id ?? uid() })

/* ---------- journal, mood, sleep, breathing ---------- */
const blankDay = (date: T.ISODate): T.JournalDay => ({ date, mood: null, diary: '', good: ['', '', ''] })
export const saveJournal = (date: T.ISODate, p: Partial<Omit<T.JournalDay, 'date'>>): Promise<void> =>
  db.transaction('rw', db.journal, db.xpEvents, async () => {
    const day = { ...((await db.journal.get(date)) ?? blankDay(date)), ...p }
    await db.journal.put(day)
    await xp(`mood|${date}`, 'mood', date, day.mood !== null)
    await xp(`journal|${date}`, 'journal', date, Boolean(day.diary.trim() || day.good.some(g => g.trim())))
  })
export const setSleep = (date: T.ISODate, minutes: number | null): Promise<void> =>
  db.transaction('rw', db.sleep, db.xpEvents, async () => {
    if (minutes === null) await db.sleep.delete(date)
    else await db.sleep.put({ date, minutes })
    await xp(`sleep|${date}`, 'sleep', date, minutes !== null)
  })
export const logBreathing = async (minutes: number): Promise<void> => {
  if (minutes < 1) return
  const id = uid()
  const date = todayISO()
  await db.breathe.add({ id, date, minutes })
  await db.transaction('rw', db.xpEvents, () => xp(`breathe|${id}`, 'breathe', date, true))
  const h = await linked('meditation')
  if (h) await addHabitValue(h.id, date, minutes)
}

/* ---------- library ---------- */
export const addBook = async (b: { title: string; author: string; pages: number; finished: boolean }): Promise<string> => {
  const id = uid()
  await db.books.add({
    id, title: b.title, author: b.author, pages: b.pages, page: b.finished ? b.pages : 0, seed: hash(id),
    finishedOn: b.finished ? todayISO() : null, createdAt: Date.now(),
  })
  return id
}
export const updateBook = (id: string, p: Patch<T.Book>) => db.books.update(id, p)
/** Pages read today go to the reading habit; going back a few pages takes them off again. */
export const setPage = async (bookId: string, page: number): Promise<void> => {
  const b = await db.books.get(bookId)
  if (!b) return
  const to = Math.min(b.pages, Math.max(0, Math.round(page)))
  const date = todayISO()
  const id = `${bookId}|${date}`
  const before = (await db.readingLog.get(id))?.pages ?? 0
  const pages = Math.max(0, before + to - b.page)
  await db.transaction('rw', db.books, db.readingLog, db.xpEvents, async () => {
    await db.books.update(bookId, { page: to })
    if (pages) await db.readingLog.put({ id, bookId, date, pages })
    else await db.readingLog.delete(id)
    await xp(`pages|${id}`, 'pages', date, pages > 0)
  })
  const h = await linked('reading')
  if (h && pages !== before) await addHabitValue(h.id, date, pages - before)
}
export const finishBook = async (id: string, on: boolean): Promise<void> => {
  const b = await db.books.get(id)
  if (!b) return
  if (on) await setPage(id, b.pages)
  await db.transaction('rw', db.books, db.xpEvents, async () => {
    await db.books.update(id, { finishedOn: on ? todayISO() : null })
    await xp(`book|${id}`, 'book', todayISO(), on)
  })
}
export const deleteBook = (id: string): Promise<void> =>
  db.transaction('rw', db.books, db.readingLog, db.xpEvents, async () => {
    const logs = await db.readingLog.where('bookId').equals(id).toArray()
    await db.xpEvents.bulkDelete([`book|${id}`, ...logs.map(l => `pages|${l.id}`)])
    await db.readingLog.bulkDelete(logs.map(l => l.id))
    await db.books.delete(id)
  })

/* ---------- money ---------- */
const dropNoSpend = async (date: T.ISODate): Promise<void> => {
  const rows = await db.expenses.where('date').equals(date).filter(e => e.noSpend).toArray()
  if (!rows.length) return
  await db.expenses.bulkDelete(rows.map(r => r.id))
  await db.transaction('rw', db.xpEvents, () => xp(`nospend|${date}`, 'nospend', date, false))
  const h = await linked('nospend')
  if (h) await setHabitValue(h.id, date, 0)
}
export const addExpense = async (e: { title: string; amount: number; currency: string; category: string; date?: T.ISODate }): Promise<string> => {
  const date = e.date ?? todayISO()
  await dropNoSpend(date)
  const id = uid()
  await db.expenses.add({ title: e.title, amount: e.amount, currency: e.currency, category: e.category, id, date, noSpend: false, createdAt: Date.now() })
  return id
}
const plainDeleteExpense = removable('expenses')
export const deleteExpense = async (id: string): Promise<() => Promise<unknown>> => {
  const row = await db.expenses.get(id)
  if (!row?.noSpend) return plainDeleteExpense(id)
  await dropNoSpend(row.date)
  return () => logNoSpend(row.date)
}
export const logNoSpend = async (date = todayISO()): Promise<void> => {
  const settings = await db.settings.get('app')
  await db.expenses.put({
    id: `nospend|${date}`, date, title: 'Nothing today', amount: 0, currency: settings?.currency ?? 'USD', category: 'Other', noSpend: true, createdAt: Date.now(),
  })
  await db.transaction('rw', db.xpEvents, () => xp(`nospend|${date}`, 'nospend', date, true))
  const h = await linked('nospend')
  if (h) await setHabitValue(h.id, date, 1)
}
export const addQuickBuy = (q: Omit<T.QuickBuy, 'id'>) => db.quickBuys.add({ ...q, id: uid() })

/* ---------- notes, vision board, images ---------- */
export const ACHIEVED_NOTE = 'achieved-2026'
export const saveNote = async (n: Patch<T.Note> & { id?: string }): Promise<string> => {
  const id = n.id ?? uid()
  await db.transaction('rw', db.notes, async () => {
    const old = await db.notes.get(id)
    await db.notes.put({ title: '', body: '', tint: null, pinned: false, ...old, ...n, id, updatedAt: Date.now() })
  })
  return id
}
export const saveImage = async (blob: Blob): Promise<string> => {
  const id = uid()
  await db.images.add({ id, blob })
  return id
}
export const getImage = async (id: string): Promise<Blob | undefined> => (await db.images.get(id))?.blob
export const deleteImage = (id: string) => db.images.delete(id)
export const saveVision = async (v: Patch<T.VisionCard> & { title: string; id?: string }): Promise<string> => {
  const id = v.id ?? uid()
  const old = await db.visionCards.get(id)
  const n = await db.visionCards.count()
  await db.visionCards.put({
    nextStep: '', imageId: null, progress: null, goalId: null, x: (n % 3) * 0.45, y: Math.floor(n / 3) * 300 + (n % 2) * 24,
    tilt: (hash(id) % 7) - 3, z: Date.now(), ...old, ...v, id,
  })
  return id
}

/* ---------- weekly reset ---------- */
export const saveReset = (week: T.ISODate, p: Partial<Omit<T.WeeklyReset, 'week'>>): Promise<void> =>
  db.transaction('rw', db.weeklyResets, async () => {
    const old = await db.weeklyResets.get(week)
    await db.weeklyResets.put({ well: '', wait: '', next: '', priorities: ['', '', ''], taskIds: [], finished: false, ...old, ...p, week })
  })
/** Priorities become to-dos on the first day of next week. Finishing again updates them instead of doubling up. */
export const finishReset = (week: T.ISODate, nextWeek: T.ISODate): Promise<void> =>
  db.transaction('rw', db.weeklyResets, db.tasks, db.xpEvents, async () => {
    const r = await db.weeklyResets.get(week)
    if (!r) return
    const taskIds: string[] = []
    for (const [i, title] of r.priorities.entries()) {
      const id = r.taskIds[i] ?? ''
      const exists = id ? await db.tasks.get(id) : undefined
      if (!title.trim()) {
        if (exists && !exists.done) await db.tasks.delete(id)
        taskIds.push('')
      } else if (exists) {
        await updateTask(id, { title: title.trim() })
        taskIds.push(id)
      } else taskIds.push(await addTask({ title: title.trim(), due: nextWeek }))
    }
    await saveReset(week, { finished: true, taskIds })
    await xp(`reset|${week}`, 'reset', todayISO(), true)
  })

export const unlockTrophies = (ids: string[], date: T.ISODate) => db.trophies.bulkPut(ids.map(id => ({ id, date })))

/* ---------- everything ---------- */
export const deleteEverything = (): Promise<void> =>
  db.transaction('rw', [...DATA_TABLES.map(tableOf), db.kv], async () => {
    for (const t of DATA_TABLES) await tableOf(t).clear()
    await db.kv.delete('timer')
    await db.profile.add(newProfile())
    await db.settings.add(newSettings())
  })

export const isFuture = (date: T.ISODate): boolean => fromISO(date) > fromISO(todayISO())
