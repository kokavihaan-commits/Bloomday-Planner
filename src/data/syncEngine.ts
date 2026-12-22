import Dexie, { type Transaction } from 'dexie'
import { blobToDataUrl, dataUrlToBlob } from './backup'
import { DATA_TABLES, type DataTable, type OutboxRow, type PlannerDB } from './db'

export interface RemoteRow { tbl: string; id: string; data: Record<string, unknown> | null; deleted: boolean; at: number; rev: number }
export interface Remote {
  /** Rows changed after `rev`, oldest first. */
  pull(rev: number): Promise<RemoteRow[]>
  push(rows: Omit<RemoteRow, 'rev'>[]): Promise<void>
}
interface SyncState { user: string; rev: number }
type Marked = Transaction & { fromSync?: boolean }

/**
 * Offline-first sync. Local changes are noted in the outbox; each run pulls, then pushes.
 * The newest edit of a row wins, row by row.
 */
export class SyncEngine {
  private noted = new Map<string, OutboxRow>()
  private flushing: Promise<void> = Promise.resolve()
  constructor(private db: PlannerDB, private onChange: () => void = () => undefined, private now: () => number = Date.now) {
    for (const t of DATA_TABLES) {
      const hook = db.table(t).hook
      hook('creating', (key, _row, trans) => { this.note(t, String(key), false, trans) })
      hook('updating', (_changes, key, _row, trans) => { this.note(t, String(key), false, trans) })
      hook('deleting', (key, _row, trans) => { this.note(t, String(key), true, trans) })
    }
  }
  private note(table: DataTable, id: string, deleted: boolean, trans: Marked): void {
    if (trans.fromSync) return
    const key = `${table}|${id}`
    if (!this.noted.size) this.flushing = new Promise(r => setTimeout(() => void this.flush().then(r, r), 0))
    this.noted.set(key, { key, table, id, at: this.now(), deleted })
  }
  private async flush(): Promise<void> {
    const rows = [...this.noted.values()]
    this.noted.clear()
    if (!rows.length) return
    await Dexie.ignoreTransaction(() => this.db.outbox.bulkPut(rows))
    this.onChange()
  }
  private table(name: string) {
    return this.db.table<Record<string, unknown>, string>(name)
  }
  private keyOf(name: string, row: Record<string, unknown>): string {
    return row[this.table(name).schema.primKey.keyPath as string] as string
  }

  /** Returns the number of rows that moved in either direction. */
  async run(user: string, remote: Remote): Promise<number> {
    await this.flushing
    let state = (await this.db.kv.get('sync'))?.value as SyncState | undefined
    const first = state?.user !== user
    if (first || !state) state = { user, rev: 0 }
    let moved = 0
    const seen = new Set<string>()
    for (;;) {
      const rows = (await remote.pull(state.rev)).filter(r => (DATA_TABLES as readonly string[]).includes(r.tbl))
      if (!rows.length) break
      const ready = rows.map(r => (r.tbl === 'images' && r.data ? { ...r, data: { id: r.id, blob: dataUrlToBlob(String(r.data.data)) } } : r))
      const rev = rows.at(-1)!.rev
      await this.db.transaction('rw', [...DATA_TABLES.map(t => this.db.table(t)), this.db.outbox, this.db.kv], async trans => {
        (trans as Marked).fromSync = true
        for (const r of ready) {
          const key = `${r.tbl}|${r.id}`
          seen.add(key)
          const mine = await this.db.outbox.get(key)
          if (mine && !first && mine.at > r.at) continue // my edit is newer and will be pushed
          if (r.deleted || !r.data) await this.table(r.tbl).delete(r.id)
          else await this.table(r.tbl).put(r.data)
          if (mine) await this.db.outbox.delete(key)
          moved++
        }
        if (!first) await this.db.kv.put({ key: 'sync', value: { user, rev } })
      })
      state.rev = rev
    }
    if (first) {
      // Joining: what the account already has wins, and anything only this device has is added.
      for (const t of DATA_TABLES) {
        const rows = await this.table(t).toArray()
        const extra = rows.map(r => this.keyOf(t, r)).filter(id => !seen.has(`${t}|${id}`))
        await this.db.outbox.bulkPut(extra.map(id => ({ key: `${t}|${id}`, table: t, id, at: this.now(), deleted: false })))
      }
      await this.db.kv.put({ key: 'sync', value: state })
    }
    for (;;) {
      const batch = await this.db.outbox.limit(40).toArray()
      if (!batch.length) break
      const rows = await Promise.all(batch.map(async (o): Promise<Omit<RemoteRow, 'rev'>> => {
        const row = o.deleted ? undefined : await this.table(o.table).get(o.id)
        const data = row && o.table === 'images' ? { data: await blobToDataUrl(row.blob as Blob) } : (row ?? null)
        return { tbl: o.table, id: o.id, data, deleted: !row, at: o.at }
      }))
      await remote.push(rows)
      await this.db.transaction('rw', this.db.outbox, async () => {
        // Keep anything edited again while the request was on its way.
        for (const o of batch) if ((await this.db.outbox.get(o.key))?.at === o.at) await this.db.outbox.delete(o.key)
      })
      moved += rows.length
    }
    return moved
  }
}
