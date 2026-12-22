import { Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { useHabits } from '../data/hooks'
import { addGoal, updateGoal } from '../data/repo'
import type { Goal, Milestone } from '../data/types'
import { uid } from '../lib/id'
import { AreaField, Button, Dialog, IconButton, SelectField, Tabs, TextField } from './ui'

export const GOAL_CATEGORIES = ['Health', 'Learning', 'Work', 'Money', 'People', 'Home', 'Creative', 'Travel']
export const CategoryField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
  const id = useId()
  return <><TextField label="Category" hint="optional" list={id} maxLength={24} value={value} onChange={e => onChange(e.target.value)} placeholder="Health" /><datalist id={id}>{GOAL_CATEGORIES.map(c => <option key={c} value={c} />)}</datalist></>
}

export const GoalForm = ({ goal, onClose }: { goal?: Goal; onClose: () => void }) => {
  const habits = useHabits()
  const [g, setG] = useState({
    title: goal?.title ?? '', category: goal?.category ?? '', month: goal?.month ?? '', why: goal?.why ?? '', kind: goal?.kind ?? ('steps' as Goal['kind']),
    target: String(goal?.target || 10), current: String(goal?.current ?? 0), unit: goal?.unit ?? '', habitId: goal?.habitId ?? '', steps: goal?.steps ?? ([] as Milestone[]),
  })
  const [step, setStep] = useState('')
  const patch = (p: Partial<typeof g>): void => setG({ ...g, ...p })
  const withStep = (): Milestone[] => (step.trim() ? [...g.steps, { id: uid(), title: step.trim(), done: false }] : g.steps)
  const ok = g.title.trim() !== '' && (g.kind === 'steps' || Number(g.target) > 0)
  const save = async (): Promise<void> => {
    const row = {
      title: g.title.trim(), category: g.category.trim(), month: g.month || null, why: g.why.trim(), kind: g.kind, target: Number(g.target) || 0,
      current: Number(g.current) || 0, unit: g.unit.trim(), habitId: g.kind === 'number' ? g.habitId || null : null, steps: withStep().filter(s => s.title.trim()),
    }
    await (goal ? updateGoal(goal.id, row) : addGoal(row))
    onClose()
  }
  return (
    <Dialog title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (ok) void save() }}>
        <TextField label="Goal" value={g.title} autoFocus maxLength={90} placeholder="Run a 5k without stopping" onChange={e => patch({ title: e.target.value })} />
        <div className="grid grid-cols-2 gap-3"><CategoryField value={g.category} onChange={category => patch({ category })} /><TextField label="Target month" hint="optional" type="month" value={g.month} onChange={e => patch({ month: e.target.value })} /></div>
        <AreaField label="Why it matters" hint="one line" rows={2} maxLength={140} value={g.why} onChange={e => patch({ why: e.target.value.replace(/\n/g, ' ') })} />
        <Tabs label="How to track it" value={g.kind} onChange={kind => patch({ kind })} options={[{ value: 'steps', label: 'Milestones' }, { value: 'number', label: 'A number' }]} />
        {g.kind === 'number' ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <TextField label={g.habitId ? 'Head start' : 'So far'} type="number" min={0} step="any" value={g.current} onChange={e => patch({ current: e.target.value })} />
              <TextField label="Target" type="number" min={1} step="any" value={g.target} onChange={e => patch({ target: e.target.value })} />
              <TextField label="Unit" value={g.unit} maxLength={14} placeholder="km" onChange={e => patch({ unit: e.target.value })} />
            </div>
            <SelectField label="Count a habit automatically" value={g.habitId} onChange={habitId => patch({ habitId })} options={[{ value: '', label: 'No, I will count it myself' }, ...habits.map(h => ({ value: h.id, label: h.title }))]} />
          </>
        ) : (
          <div className="space-y-2">
            {g.steps.map(s => (
              <div key={s.id} className="flex gap-1">
                <input aria-label="Milestone" className="field" value={s.title} onChange={e => patch({ steps: g.steps.map(x => (x.id === s.id ? { ...x, title: e.target.value } : x)) })} />
                <IconButton label={`Remove ${s.title}`} onClick={() => patch({ steps: g.steps.filter(x => x.id !== s.id) })}><Trash2 size={16} /></IconButton>
              </div>
            ))}
            <div className="flex gap-2">
              <input aria-label="New milestone" className="field" value={step} placeholder="Add a milestone" onChange={e => setStep(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && step.trim()) { e.preventDefault(); patch({ steps: withStep() }); setStep('') } }} />
              <Button disabled={!step.trim()} onClick={() => { patch({ steps: withStep() }); setStep('') }}>Add</Button>
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" tone="solid" disabled={!ok}>{goal ? 'Save goal' : 'Add goal'}</Button></div>
      </form>
    </Dialog>
  )
}
