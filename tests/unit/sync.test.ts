import { beforeEach, expect, it } from 'vitest'
import { PlannerDB } from '../../src/data/db'
import { SyncEngine, type Remote, type RemoteRow } from '../../src/data/syncEngine'

/** Stands in for the server table: one row per key, each write gets a higher rev. */
class FakeServer implements Remote {
  rows = new Map<string, RemoteRow>()
  rev = 0
  offline = false
  async pull(rev: number) {
    if (this.offline) throw new Error('offline')
    return [...this.rows.values()].filter(r => r.rev > rev).sort((a, b) => a.rev - b.rev).slice(0, 3).map(r => structuredClone(r))
  }
  async push(rows: Omit<RemoteRow, 'rev'>[]) {
    if (this.offline) throw new Error('offline')
    for (const r of rows) this.rows.set(`${r.tbl}|${r.id}`, { ...structuredClone(r), rev: ++this.rev })
  }
}
let n = 0
let time = 1000
const device = () => {
  const db = new PlannerDB(`device${n++}`)
  const engine = new SyncEngine(db, undefined, () => ++time)
  return { db, sync: () => engine.run('me', server) }
}
const note = (id: string, title: string) => ({ id, title, body: '', tint: null, pinned: false, updatedAt: 0 })
let server: FakeServer
beforeEach(() => { server = new FakeServer() })

it('carries new, changed and deleted rows both ways', async () => {
  const [a, b] = [device(), device()]
  await a.db.notes.bulkAdd([note('1', 'One'), note('2', 'Two'), note('3', 'Three'), note('4', 'Four')])
  await a.sync()
  await b.sync()
  expect(await b.db.notes.count()).toBe(4)
  await b.db.notes.update('1', { title: 'Changed' })
  await b.db.notes.delete('2')
  await b.sync()
  await a.sync()
  expect((await a.db.notes.toArray()).map(x => x.title)).toEqual(['Changed', 'Three', 'Four'])
  expect(await a.sync()).toBe(0) // settles: received rows are not echoed back
})
it('keeps the newest edit when both devices changed the same row', async () => {
  const [a, b] = [device(), device()]
  await a.db.notes.add(note('1', 'Start'))
  await a.sync()
  await b.sync()
  await a.db.notes.update('1', { title: 'Older' })
  await new Promise(r => setTimeout(r, 5))
  await b.db.notes.update('1', { title: 'Newer' })
  await b.sync()
  await a.sync()
  await b.sync()
  expect([(await a.db.notes.get('1'))!.title, (await b.db.notes.get('1'))!.title]).toEqual(['Newer', 'Newer'])
})
it('keeps offline changes and sends them later', async () => {
  const a = device()
  await a.sync()
  server.offline = true
  await a.db.notes.add(note('1', 'Offline'))
  await expect(a.sync()).rejects.toThrow()
  expect(await a.db.outbox.count()).toBe(1)
  server.offline = false
  await a.sync()
  expect(server.rows.get('notes|1')!.data).toMatchObject({ title: 'Offline' })
})
it('joining an account keeps its data and adds what this device had', async () => {
  const [a, b] = [device(), device()]
  await a.db.profile.add({ id: 'me', name: 'Mira', age: null, step: 9, onboarded: true })
  await a.sync()
  await b.db.profile.add({ id: 'me', name: '', age: null, step: 0, onboarded: false })
  await b.db.notes.add(note('9', 'Only on b'))
  await b.sync()
  await a.sync()
  expect((await b.db.profile.get('me'))!.name).toBe('Mira')
  expect((await a.db.notes.get('9'))!.title).toBe('Only on b')
})
it('syncs photos and clearing a table', async () => {
  const [a, b] = [device(), device()]
  await a.db.images.add({ id: 'p', blob: new Blob([new Uint8Array([9, 250, 3])], { type: 'image/webp' }) })
  await a.sync()
  await b.sync()
  const got = (await b.db.images.get('p'))!.blob
  expect([got.type, [...new Uint8Array(await got.arrayBuffer())]]).toEqual(['image/webp', [9, 250, 3]])
  await b.db.images.clear()
  await b.sync()
  await a.sync()
  expect(await a.db.images.count()).toBe(0)
})
