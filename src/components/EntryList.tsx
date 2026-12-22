import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { ACHIEVED_NOTE, deleteBoardCard, deleteNote, saveBoardCard, saveNote } from '../data/repo'
import { useTable } from '../data/hooks'
import { TINTS } from '../data/defaults'
import { IconButton, useAutosave } from './ui'

interface Entry { id: string; text: string }
const Row = ({ entry, onEdit, onRemove }: { entry: Entry; onEdit: (t: string) => unknown; onRemove: () => unknown }) => {
  const [v, set] = useAutosave(entry.text, t => (t.trim() ? onEdit(t.trim()) : undefined))
  return (
    <li className="flex items-center gap-1">
      <input aria-label="Edit entry" className="field" value={v} onChange={e => set(e.target.value)} />
      <IconButton label={`Remove ${entry.text}`} onClick={() => void onRemove()}><Trash2 size={17} /></IconButton>
    </li>
  )
}
const EntryList = ({ label, placeholder, entries, onAdd, onEdit, onRemove }: {
  label: string; placeholder: string; entries: Entry[]; onAdd: (t: string) => unknown; onEdit: (id: string, t: string) => unknown; onRemove: (id: string) => unknown
}) => {
  const [text, setText] = useState('')
  const add = (): void => {
    if (!text.trim()) return
    void onAdd(text.trim())
    setText('')
  }
  return (
    <div className="space-y-2">
      {entries.length > 0 && <ul className="space-y-2">{entries.map(e => <Row key={e.id} entry={e} onEdit={t => onEdit(e.id, t)} onRemove={() => onRemove(e.id)} />)}</ul>}
      <form className="flex items-center gap-1" onSubmit={e => { e.preventDefault(); add() }}>
        {/* Saved on blur too, so pressing Next never loses the last line. */}
        <input aria-label={label} className="field" value={text} placeholder={placeholder} onChange={e => setText(e.target.value)} onBlur={add} />
        <IconButton label="Add" type="submit" solid><Plus size={19} /></IconButton>
      </form>
    </div>
  )
}

/** The pinned note is the only copy of these, one line each. */
export const Achievements = () => {
  const body = useTable('notes').find(n => n.id === ACHIEVED_NOTE)?.body ?? ''
  const lines = body.split('\n').filter(l => l.trim())
  const write = (next: string[]) =>
    next.length ? saveNote({ id: ACHIEVED_NOTE, title: 'What I achieved in 2026', body: next.join('\n'), pinned: true }) : deleteNote(ACHIEVED_NOTE)
  return (
    <EntryList
      label="Something you achieved in 2026" placeholder="Learned to swim" entries={lines.map((text, i) => ({ id: String(i), text }))}
      onAdd={t => write([...lines, t])} onEdit={(id, t) => write(lines.map((l, i) => (String(i) === id ? t : l)))} onRemove={id => write(lines.filter((_, i) => String(i) !== id))}
    />
  )
}
export const Improvements = () => {
  const cards = [...useTable('boardCards')].sort((a, b) => a.order - b.order)
  return (
    <EntryList
      label="Something to do better in 2027" placeholder="Call my grandparents more often" entries={cards}
      onAdd={text => saveBoardCard({ text, tint: TINTS[cards.length % TINTS.length] })}
      onEdit={(id, text) => saveBoardCard({ ...cards.find(c => c.id === id)!, text })} onRemove={deleteBoardCard}
    />
  )
}
