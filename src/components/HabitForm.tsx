import { useState } from 'react'
import { Flower } from '../art/Flower'
import { SPECIES, TINTS, type HabitInput } from '../data/defaults'
import { addHabit, updateHabit } from '../data/repo'
import type { Area, Habit, HabitType, Species } from '../data/types'
import { HABIT_ICONS, HabitIcon } from './habitIcons'
import { Button, cx, Dialog, SelectField, TextField, TintPicker } from './ui'

export const HabitForm = ({ habit, count, onClose }: { habit?: Habit; count: number; onClose: () => void }) => {
  const [h, setH] = useState<HabitInput>(habit ?? {
    title: '', icon: 'sparkles', tint: TINTS[count % TINTS.length]!, species: SPECIES[count % SPECIES.length]!, type: 'yesno', target: 1, unit: '', area: 'life', link: null,
  })
  const [target, setTarget] = useState(String(h.target))
  const patch = (p: Partial<HabitInput>): void => setH({ ...h, ...p })
  const n = Number(target)
  const ok = h.title.trim() !== '' && (h.type === 'yesno' || (n > 0 && n <= (h.type === 'weekly' ? 7 : 10000)))
  const save = async (): Promise<void> => {
    const { title, icon, tint, species, type, unit, area, link } = h
    const clean = { title: title.trim(), icon, tint, species, type, unit: type === 'duration' ? 'min' : unit.trim(), area, link, target: type === 'yesno' ? 1 : n }
    await (habit ? updateHabit(habit.id, clean) : addHabit(clean))
    onClose()
  }
  return (
    <Dialog title={habit ? 'Edit habit' : 'New habit'} onClose={onClose}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (ok) void save() }}>
        <TextField label="Name" value={h.title} autoFocus maxLength={60} onChange={e => patch({ title: e.target.value })} placeholder="Water the plants" />
        <SelectField<HabitType>
          label="How do you measure it?" value={h.type}
          onChange={type => { patch({ type }); setTarget(type === 'yesno' ? '1' : type === 'weekly' ? '3' : type === 'duration' ? '15' : '10') }}
          options={[{ value: 'yesno', label: 'Done or not' }, { value: 'count', label: 'A number each day' }, { value: 'duration', label: 'Minutes each day' }, { value: 'weekly', label: 'A few days each week' }]}
        />
        {h.type !== 'yesno' && (
          <div className="grid grid-cols-2 gap-3">
            <TextField label={h.type === 'weekly' ? 'Days a week' : h.type === 'duration' ? 'Minutes' : 'Daily target'} type="number" inputMode="numeric" min={1} max={h.type === 'weekly' ? 7 : 10000} value={target} onChange={e => setTarget(e.target.value)} />
            {h.type === 'count' && <TextField label="Unit" value={h.unit} maxLength={16} placeholder="pages" onChange={e => patch({ unit: e.target.value })} />}
          </div>
        )}
        <SelectField<Area> label="Part of life" value={h.area} onChange={area => patch({ area })} options={[{ value: 'body', label: 'Body' }, { value: 'mind', label: 'Mind' }, { value: 'life', label: 'Life' }]} />
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Icon</legend>
          <div className="flex flex-wrap gap-1">
            {Object.keys(HABIT_ICONS).map(i => (
              <button key={i} type="button" aria-label={i} aria-pressed={i === h.icon} onClick={() => patch({ icon: i })} className={cx('grid size-9 place-items-center rounded-full', i === h.icon ? 'bg-accent text-on-accent' : 'bg-inset')}><HabitIcon name={i} size={17} /></button>
            ))}
          </div>
        </fieldset>
        <TintPicker label="Colour" value={h.tint} onChange={tint => patch({ tint })} options={TINTS} />
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Flower</legend>
          <div className="grid grid-cols-6 gap-1.5">
            {SPECIES.map((s: Species) => (
              <button key={s} type="button" aria-label={s} aria-pressed={s === h.species} onClick={() => patch({ species: s })} className={cx('grid place-items-center rounded-2xl border-2 bg-inset pt-2', s === h.species ? 'border-accent-ink' : 'border-transparent')}><Flower species={s} open height={50} /></button>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" tone="solid" disabled={!ok}>{habit ? 'Save habit' : 'Add habit'}</Button></div>
      </form>
    </Dialog>
  )
}
