import { ImagePlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { storePhoto } from '../data/images'
import { toast } from '../state/ui'
import { Button } from './ui'

export const PhotoButton = ({ label, onPhoto, longest }: { label: string; onPhoto: (id: string) => unknown; longest?: number }) => {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const read = async (f: File | undefined): Promise<void> => {
    if (!f) return
    setBusy(true)
    try {
      await onPhoto(await storePhoto(f, longest))
    } catch (e) {
      toast((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <>
      <Button disabled={busy} onClick={() => input.current?.click()}><ImagePlus size={17} />{busy ? 'Saving photo' : label}</Button>
      <input ref={input} type="file" accept="image/*" aria-label={label} className="hidden" onChange={e => { void read(e.target.files?.[0]); e.target.value = '' }} />
    </>
  )
}
