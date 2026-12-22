import { Pin, PinOff, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Flower } from '../art/Flower'
import { AreaField, Button, cx, Dialog, Empty, IconButton, PageHead, TextField, TintPicker, useAutosave } from '../components/ui'
import { TINTS } from '../data/defaults'
import { useTable } from '../data/hooks'
import { deleteNote, saveNote } from '../data/repo'
import type { Note, Tint } from '../data/types'
import { uid } from '../lib/id'
import { toast } from '../state/ui'

type Draft = Pick<Note, 'title' | 'body' | 'tint' | 'pinned'>
const NoteDialog = ({ id, note, onClose }: { id: string; note: Note | undefined; onClose: () => void }) => {
  const [first] = useState<Draft>({ title: note?.title ?? '', body: note?.body ?? '', tint: note?.tint ?? null, pinned: note?.pinned ?? false })
  const [n, setN] = useAutosave<Draft>(first, v => (note || v.title.trim() || v.body.trim() ? saveNote({ id, ...v }) : undefined))
  return (
    <Dialog title={note ? 'Note' : 'New note'} onClose={onClose}>
      <div className="space-y-4">
        <TextField label="Title" value={n.title} autoFocus onChange={e => setN({ ...n, title: e.target.value })} />
        <AreaField label="Note" rows={8} value={n.body} onChange={e => setN({ ...n, body: e.target.value })} />
        <TintPicker label="Colour" value={n.tint ?? 'plain'} onChange={t => setN({ ...n, tint: t === 'plain' ? null : (t as Tint) })} options={['plain', ...TINTS] as const} />
        <div className="flex justify-between"><Button aria-pressed={n.pinned} onClick={() => setN({ ...n, pinned: !n.pinned })}>{n.pinned ? <PinOff size={16} /> : <Pin size={16} />}{n.pinned ? 'Unpin' : 'Pin'}</Button><Button tone="solid" onClick={onClose}>Done</Button></div>
      </div>
    </Dialog>
  )
}
export const NotesPage = () => {
  const notes = useTable('notes')
  const [open, setOpen] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const list = notes.filter(n => `${n.title} ${n.body}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt)
  return (
    <>
      <PageHead title="Notes">
        <label className="relative"><Search size={17} className="absolute left-3.5 top-3.5 text-muted" aria-hidden /><input type="search" aria-label="Search notes" className="field !w-52 !rounded-full !pl-10" placeholder="Search notes" value={q} onChange={e => setQ(e.target.value)} /></label>
        <Button tone="solid" onClick={() => setOpen(uid())}><Plus size={17} />New note</Button>
      </PageHead>
      {list.length ? (
        <ul className="gap-4 sm:columns-2 lg:columns-3">
          {list.map(n => (
            <li key={n.id} data-note={n.title} className={cx('relative mb-4 break-inside-avoid rounded-card border border-line text-ink shadow-[var(--shadow)]', !n.tint && 'bg-card')} style={n.tint ? { background: `var(--t-${n.tint})` } : undefined}>
              <button type="button" onClick={() => setOpen(n.id)} className="block w-full rounded-card p-5 pb-12 text-left"><h2 className="text-[27px] [overflow-wrap:anywhere]">{n.title || 'Untitled'}</h2><span className="mt-1.5 line-clamp-[12] whitespace-pre-wrap [overflow-wrap:anywhere]">{n.body}</span></button>
              <span className="absolute bottom-2 right-2 flex"><IconButton label={n.pinned ? `Unpin ${n.title}` : `Pin ${n.title}`} aria-pressed={n.pinned} className="!text-ink" onClick={() => void saveNote({ id: n.id, pinned: !n.pinned })}><Pin size={16} fill={n.pinned ? 'currentColor' : 'none'} /></IconButton><IconButton label={`Delete ${n.title}`} className="!text-ink" onClick={async () => toast('Note deleted', await deleteNote(n.id))}><Trash2 size={16} /></IconButton></span>
            </li>
          ))}
        </ul>
      ) : <div className="card"><Empty art={<Flower species="forgetmenot" open height={96} />} title={q ? 'No note has those words' : 'A place for loose thoughts'}>{q ? 'Try fewer letters.' : 'Lists, lines from books, things to tell someone.'}</Empty></div>}
      {open && <NoteDialog key={open} id={open} note={notes.find(n => n.id === open)} onClose={() => setOpen(null)} />}
    </>
  )
}
