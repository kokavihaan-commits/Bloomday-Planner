import { ListPlus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { ItemRow } from '../components/ItemRow'
import { Button, Card, cx, Dialog, IconButton, Tick } from '../components/ui'
import { useDay, useTable } from '../data/hooks'
import { addTask, setItemDone, setTopThree } from '../data/repo'
import { nowAndNext } from '../lib/schedule'
import { useClock } from '../state/clock'
import { useUI } from '../state/ui'

const AddLine = ({ label, placeholder, onAdd }: { label: string; placeholder: string; onAdd: (t: string) => unknown }) => {
  const [text, setText] = useState('')
  return (
    <form className="flex flex-1 items-center gap-1.5" onSubmit={e => { e.preventDefault(); if (text.trim()) { void onAdd(text.trim()); setText('') } }}>
      <input aria-label={label} className="field !rounded-full" value={text} placeholder={placeholder} onChange={e => setText(e.target.value)} />
      <IconButton type="submit" label={label} solid><Plus size={18} /></IconButton>
    </form>
  )
}

export const TodayTasks = () => {
  const { today, minute } = useClock()
  const items = useDay(today)
  const { now, next } = nowAndNext(items, minute)
  const live = items.filter(i => !i.skipped)
  const left = live.filter(i => !i.done).length
  return (
    <Card title="Today’s tasks" action={live.length ? <span className="text-sm text-muted">{left ? `${left} left` : 'All done'}</span> : undefined}>
      {live.length === 0 && <p className="mb-3 text-muted">Nothing on the list. Add one thing, or enjoy the quiet.</p>}
      <ul className="-mx-2 mb-3 space-y-0.5">{[...live, ...items.filter(i => i.skipped)].map(i => <ItemRow key={i.key} item={i} date={today} badge={i.key === now ? 'Now' : i.key === next ? 'Next' : undefined} />)}</ul>
      <AddLine label="Add a task for today" placeholder="Something for today" onAdd={title => addTask({ title })} />
    </Card>
  )
}

export const TopThree = () => {
  const { today } = useClock()
  const items = useDay(today)
  const keys = useTable('topThree').find(t => t.date === today)?.keys ?? []
  const [choosing, setChoosing] = useState(false)
  const picks = keys.flatMap(k => items.find(i => i.key === k && !i.skipped) ?? [])
  const rest = items.filter(i => !i.skipped && !i.done && !keys.includes(i.key))
  const put = (k: string[]) => setTopThree(today, k)
  const kept = picks.map(p => p.key)
  return (
    <Card title="Top three">
      <ol className="space-y-1">
        {picks.map((p, i) => (
          <li key={p.key} className="flex items-center gap-1">
            <span aria-hidden className="w-7 text-center font-serif text-3xl text-accent-ink">{i + 1}</span>
            <button type="button" className={cx('min-h-11 min-w-0 flex-1 text-left leading-snug [overflow-wrap:anywhere]', p.done && 'line-through opacity-70')} onClick={() => useUI.setState({ item: { item: p, date: today } })}>{p.title}</button>
            <Tick on={p.done} label={`${p.title} done`} onToggle={() => setItemDone(p.key, today, !p.done)} />
            <IconButton label={`Take ${p.title} out of the top three`} className="!size-8" onClick={() => void put(kept.filter(k => k !== p.key))}><X size={15} /></IconButton>
          </li>
        ))}
      </ol>
      {picks.length < 3 && (
        <div className="mt-2 space-y-2">
          {picks.length === 0 && <p className="text-muted">What would make today feel good?</p>}
          <div className="flex gap-1.5">
            <AddLine label="Add to the top three" placeholder={picks.length ? 'Another' : 'The one that matters most'} onAdd={async title => put([...kept, `task:${await addTask({ title })}`])} />
            {rest.length > 0 && <IconButton label="Choose from today’s tasks" className="border border-line" onClick={() => setChoosing(true)}><ListPlus size={18} /></IconButton>}
          </div>
        </div>
      )}
      {choosing && (
        <Dialog title="Choose from today" onClose={() => setChoosing(false)}>
          <div className="grid gap-2">{rest.map(i => <Button key={i.key} className="!justify-start text-left" onClick={() => { void put([...kept, i.key]); setChoosing(false) }}>{i.title}</Button>)}</div>
        </Dialog>
      )}
    </Card>
  )
}
