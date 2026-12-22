import { beforeEach, describe, expect, it } from 'vitest'
import { exportAll, importAll, readBackup } from '../../src/data/backup'
import { DATA_TABLES, db, tableOf } from '../../src/data/db'
import { PRESETS } from '../../src/data/defaults'
import * as repo from '../../src/data/repo'
import { addDays, weekdayOf } from '../../src/lib/dates'
import { blocksForDate } from '../../src/lib/schedule'

const today = repo.todayISO()
const preset = (link: string) => PRESETS.find(p => p.link === link)!
const totalXp = async () => (await db.xpEvents.toArray()).reduce((n, e) => n + e.amount, 0)
beforeEach(async () => {
  await db.delete()
  await db.open()
  await repo.ensureBasics()
})

describe('XP follows the action', () => {
  it('habit: given at the target, removed when undone', async () => {
    const id = await repo.addHabit(preset('water'))
    await repo.addHabitValue(id, today, 7)
    expect(await totalXp()).toBe(0)
    await repo.addHabitValue(id, today, 1)
    await repo.addHabitValue(id, today, 1)
    expect(await totalXp()).toBe(10)
    await repo.addHabitValue(id, today, -3)
    expect(await totalXp()).toBe(0)
  })
  it('task, journal, mood', async () => {
    const id = await repo.addTask({ title: 'A' })
    await repo.setTaskDone(id, true)
    await repo.saveJournal(today, { mood: 4, diary: 'hi' })
    expect(await totalXp()).toBe(18)
    await repo.setTaskDone(id, false)
    await repo.saveJournal(today, { mood: null, diary: ' ' })
    expect(await totalXp()).toBe(0)
  })
  it('deleting a finished task takes its XP, undo gives both back', async () => {
    const id = await repo.addTask({ title: 'A' })
    await repo.setTaskDone(id, true)
    const undo = await repo.deleteTask(id)
    expect(await totalXp()).toBe(0)
    await undo()
    expect(await totalXp()).toBe(5)
    expect(await db.tasks.get(id)).toMatchObject({ done: true })
  })
})

describe('schedule', () => {
  const wd = weekdayOf(today)
  it('keeps past days, ticks and XP when the template changes', async () => {
    const past = addDays(today, -7)
    await repo.saveTemplate([{ weekday: wd, title: 'School', start: '08:00', end: '14:00' }], addDays(today, -14))
    const old = (await db.scheduleBlocks.toArray())[0]!
    await repo.setBlockStatus(old.id, past, 'done')
    await repo.setBlockStatus(old.id, today, 'done')
    await repo.changeBlockAlways(old.id, today, { start: '09:00' })
    const see = async (d: string) => blocksForDate(await db.scheduleBlocks.toArray(), await db.scheduleLog.toArray(), d)
    expect(await see(past)).toMatchObject([{ start: '08:00', done: true }])
    expect(await see(today)).toMatchObject([{ start: '09:00', done: true }])
    expect(await totalXp()).toBe(10)
    await repo.saveTemplate([])
    expect(await see(today)).toEqual([])
    expect(await see(past)).toHaveLength(1)
  })
  it('one-day changes leave the template alone', async () => {
    await repo.saveTemplate([{ weekday: wd, title: 'School', start: '08:00', end: '14:00' }])
    const b = (await db.scheduleBlocks.toArray())[0]!
    await repo.changeBlockOnce(b.id, today, { title: 'Exam' })
    expect(await db.scheduleBlocks.get(b.id)).toMatchObject({ title: 'School' })
  })
})

describe('links', () => {
  it('pages count toward reading and a linked goal', async () => {
    const h = await repo.addHabit(preset('reading'))
    const g = await repo.addGoal({ title: 'Read 30', kind: 'number', target: 30, habitId: h })
    const b = await repo.addBook({ title: 'X', author: '', pages: 100, finished: false })
    await repo.setPage(b, 30)
    expect((await db.habitLog.toArray())[0]).toMatchObject({ value: 30, done: true })
    expect((await db.goals.get(g))!.achievedOn).toBe(today)
    await repo.setPage(b, 12)
    expect((await db.habitLog.toArray())[0]).toMatchObject({ value: 12, done: false })
    expect((await db.goals.get(g))!.achievedOn).toBeNull()
  })
  it('"Nothing today" completes the habit; spending undoes it', async () => {
    const h = await repo.addHabit(preset('nospend'))
    await repo.logNoSpend()
    expect(await db.habitLog.where('habitId').equals(h).count()).toBe(1)
    await repo.addExpense({ title: 'Tea', amount: 2, currency: 'USD', category: 'Coffee' })
    expect(await db.habitLog.count()).toBe(0)
    expect(await db.expenses.count()).toBe(1)
  })
  it('weekly reset priorities become tasks once', async () => {
    await repo.saveReset(today, { priorities: ['A', '', 'B'] })
    await repo.finishReset(today, addDays(today, 7))
    await repo.finishReset(today, addDays(today, 7))
    expect((await db.tasks.toArray()).map(t => t.title).sort()).toEqual(['A', 'B'])
  })
})

it('export, delete everything, import restores every table', async () => {
  await repo.saveProfile({ name: 'Test', onboarded: true })
  await repo.addTask({ title: 'A' })
  await repo.saveNote({ title: 'N' })
  await repo.saveImage(new Blob([new Uint8Array([1, 2, 250])], { type: 'image/webp' }))
  const before = await exportAll()
  await repo.deleteEverything()
  expect(await db.tasks.count()).toBe(0)
  await importAll(readBackup(JSON.stringify(before)))
  const after = await exportAll()
  expect(after.tables).toEqual(before.tables)
  expect(Object.keys(after.tables)).toEqual([...DATA_TABLES])
})
it('refuses files that are not backups, leaving data alone', async () => {
  await repo.addTask({ title: 'A' })
  for (const bad of ['nope', '{}', '{"version":1,"tables":{"profile":[],"tasks":[{"x":1}]}}']) expect(() => readBackup(bad)).toThrow()
  expect(await tableOf('tasks').count()).toBe(1)
})
