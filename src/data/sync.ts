import type { SupabaseClient } from '@supabase/supabase-js'
import { create } from 'zustand'
import { db } from './db'
import { SyncEngine, type Remote, type RemoteRow } from './syncEngine'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const syncAvailable = Boolean(URL && KEY)

interface SyncUI { email: string | null; status: 'idle' | 'syncing' | 'error'; at: number | null }
export const useSync = create<SyncUI>(() => ({ email: null, status: 'idle', at: null }))

let client: SupabaseClient | null = null
let user: string | null = null
let engine: SyncEngine | null = null
let running = false
let again = false
let timer = 0

const remote = (c: SupabaseClient): Remote => ({
  async pull(rev) {
    const { data, error } = await c.from('planner_rows').select('tbl,id,data,deleted,at,rev').gt('rev', rev).order('rev').limit(200)
    if (error) throw error
    return data as RemoteRow[]
  },
  async push(rows) {
    const { error } = await c.from('planner_rows').upsert(rows, { onConflict: 'user_id,tbl,id' })
    if (error) throw error
  },
})
export const syncNow = async (): Promise<void> => {
  if (!client || !user || !engine || !navigator.onLine) return
  if (running) {
    again = true
    return
  }
  running = true
  useSync.setState({ status: 'syncing' })
  try {
    await engine.run(user, remote(client))
    useSync.setState({ status: 'idle', at: Date.now() })
  } catch (e) {
    console.error('Sync failed', e)
    useSync.setState({ status: 'error' })
  }
  running = false
  if (again) {
    again = false
    void syncNow()
  }
}
const soon = (): void => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => void syncNow(), 1500)
}
/** Does nothing at all unless both keys were present when the app was built. */
export const startSync = async (): Promise<void> => {
  if (!syncAvailable) return
  engine = new SyncEngine(db, soon)
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(URL!, KEY!, { auth: { flowType: 'pkce' } })
  client.auth.onAuthStateChange((_e, session) => {
    user = session?.user.id ?? null
    useSync.setState({ email: session?.user.email ?? null })
    if (user) soon()
  })
  window.addEventListener('online', soon)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon() })
  window.setInterval(soon, 60_000)
}
export const signIn = async (email: string): Promise<void> => {
  const { error } = await client!.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } })
  if (error) throw error
}
export const signOut = async (): Promise<void> => { await client?.auth.signOut() }
