import { APP_NAME } from '../config'
import { DATA_TABLES, db, tableOf } from './db'
import { newProfile, newSettings } from './defaults'

export interface Backup { app: string; version: 1; exportedAt: number; tables: Record<string, Record<string, unknown>[]> }

export const blobToDataUrl = async (b: Blob): Promise<string> => {
  const bytes = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return `data:${b.type || 'application/octet-stream'};base64,${btoa(s)}`
}
export const dataUrlToBlob = (u: string): Blob => {
  const [head = '', body = ''] = u.split(',')
  const s = atob(body)
  return new Blob([Uint8Array.from(s, c => c.charCodeAt(0))], { type: /data:(.*?);/.exec(head)?.[1] ?? '' })
}

export const exportAll = async (): Promise<Backup> => {
  const tables: Backup['tables'] = {}
  for (const t of DATA_TABLES) {
    const rows = await tableOf(t).toArray()
    tables[t] = t === 'images' ? await Promise.all(rows.map(async r => ({ id: r.id, data: await blobToDataUrl(r.blob as Blob) }))) : rows
  }
  return { app: APP_NAME, version: 1, exportedAt: Date.now(), tables }
}

export const readBackup = (text: string): Backup => {
  let b: Partial<Backup>
  try {
    b = JSON.parse(text) as Partial<Backup>
  } catch {
    throw new Error('That file is not a planner backup: it is not valid JSON.')
  }
  if (b?.version !== 1 || typeof b.tables !== 'object' || b.tables === null || !Array.isArray(b.tables.profile)) {
    throw new Error('That file is not a planner backup this version can read.')
  }
  for (const [name, rows] of Object.entries(b.tables)) {
    const key = DATA_TABLES.includes(name as never) ? tableOf(name as never).schema.primKey.keyPath as string : null
    if (!key || !Array.isArray(rows) || rows.some(r => typeof r?.[key] !== 'string')) throw new Error(`The “${name}” part of that backup is damaged.`)
  }
  return b as Backup
}

/** Replaces everything in one transaction: if any part fails, nothing changes. */
export const importAll = async (b: Backup): Promise<void> => {
  const images = (b.tables.images ?? []).map(r => ({ id: r.id, blob: dataUrlToBlob(String(r.data)) }))
  await db.transaction('rw', DATA_TABLES.map(tableOf), async () => {
    for (const t of DATA_TABLES) {
      await tableOf(t).clear()
      await tableOf(t).bulkPut(t === 'images' ? images : (b.tables[t] ?? []))
    }
    const fresh = newSettings()
    const s = await db.settings.get('app')
    await db.settings.put({ ...fresh, ...s, widgets: { ...fresh.widgets, ...s?.widgets } })
    await db.profile.put({ ...newProfile(), ...(await db.profile.get('me')) })
  })
}
