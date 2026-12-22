import { useRef, useState } from 'react'
import { importAll, readBackup, type Backup } from '../data/backup'
import { toast } from '../state/ui'
import { Button, Confirm } from './ui'

export const ImportButton = ({ label, ask, tone }: { label: string; ask: boolean; tone?: 'soft' | 'ghost' }) => {
  const input = useRef<HTMLInputElement>(null)
  const [ready, setReady] = useState<Backup | null>(null)
  const run = async (b: Backup): Promise<void> => {
    try {
      await importAll(b)
      toast('Backup restored')
    } catch {
      toast('That backup could not be restored. Nothing was changed.')
    }
  }
  const read = async (f: File | undefined): Promise<void> => {
    if (!f) return
    try {
      const b = readBackup(await f.text())
      if (ask) setReady(b)
      else await run(b)
    } catch (e) {
      toast((e as Error).message)
    }
  }
  return (
    <>
      <Button tone={tone} onClick={() => input.current?.click()}>{label}</Button>
      <input ref={input} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={e => { void read(e.target.files?.[0]); e.target.value = '' }} />
      {ready && <Confirm title="Replace everything?" body="This swaps everything in the planner for what is in the backup. Export first if you want to keep what is here now." action="Replace with backup" onYes={() => run(ready)} onClose={() => setReady(null)} />}
    </>
  )
}
