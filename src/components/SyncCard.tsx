import { useState } from 'react'
import { signIn, signOut, syncAvailable, syncNow, useSync } from '../data/sync'
import { toast } from '../state/ui'
import { Button, Card, TextField } from './ui'

export const SyncCard = () => {
  const { email, status, at } = useSync()
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  if (!syncAvailable) return null
  const send = async (): Promise<void> => {
    try {
      await signIn(text.trim())
      setSent(true)
    } catch (e) {
      toast(`The link could not be sent: ${(e as Error).message}`)
    }
  }
  return (
    <Card title="Sync between devices">
      {email ? (
        <>
          <p className="mb-3 text-muted">Signed in as {email}. {status === 'syncing' ? 'Syncing now.' : status === 'error' ? 'The last sync did not go through. Your changes are safe here and will be sent next time.' : at ? `Last synced at ${new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : ''}</p>
          <div className="flex gap-2"><Button onClick={() => void syncNow()} disabled={status === 'syncing'}>Sync now</Button><Button tone="ghost" onClick={() => void signOut()}>Sign out</Button></div>
        </>
      ) : sent ? <p>Check {text} for a sign-in link, and open it in this browser.</p> : (
        <form className="flex max-w-md flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void send() }}>
          <div className="min-w-52 flex-1"><TextField label="Email" type="email" required value={text} onChange={e => setText(e.target.value)} /></div><Button type="submit" tone="solid">Send me a link</Button>
        </form>
      )}
    </Card>
  )
}
