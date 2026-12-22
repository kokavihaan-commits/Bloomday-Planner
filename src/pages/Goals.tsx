import { Check, Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Flower } from '../art/Flower'
import { GoalForm } from '../components/GoalForm'
import { Bar, Button, cx, Empty, IconButton, PageHead, Ring, Tabs, Tick, TintPicker, useAutosave } from '../components/ui'
import { TINTS } from '../data/defaults'
import { useTable } from '../data/hooks'
import { deleteBoardCard, deleteGoal, saveBoardCard, setGoalAchieved, toggleStep, updateGoal } from '../data/repo'
import type { BoardCard, Goal } from '../data/types'
import { pretty, prettyMonth } from '../lib/dates'
import { hash } from '../lib/id'
import { toast } from '../state/ui'
import { useGoalViews } from '../widgets/Summaries'

const GoalCard = ({ goal: g, current, ratio, onEdit }: { goal: Goal; current: number; ratio: number; onEdit: () => void }) => {
  const habit = useTable('habits').find(h => h.id === g.habitId)
  const byHand = g.kind === 'steps' && !g.steps.length
  return (
    <li className={cx('card flex flex-col gap-3 p-5', g.achievedOn && 'bg-inset')}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[13px]">
            {g.category && <span className="rounded-full px-2.5 py-0.5 font-medium text-ink" style={{ background: `var(--t-${TINTS[hash(g.category.toLowerCase()) % 9]})` }}>{g.category}</span>}
            {g.month && <span className="text-muted">{prettyMonth(g.month)}</span>}
          </p>
          <h2 className="mt-1.5 text-[28px] [overflow-wrap:anywhere]">{g.title}</h2>
          {g.why && <p className="mt-1 font-serif text-lg italic leading-snug text-muted">{g.why}</p>}
        </div>
        <Ring value={ratio} size={62} stroke={6}>{g.achievedOn ? <Check size={24} /> : <span className="text-sm font-semibold">{Math.round(ratio * 100)}%</span>}</Ring>
      </div>
      {g.kind === 'number' && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p><b className="font-serif text-3xl font-normal">{Math.round(current * 100) / 100}</b> of {g.target} {g.unit}</p>
            {!habit && <span className="flex gap-1"><IconButton label={`Less: ${g.title}`} className="border border-line" disabled={g.current <= 0} onClick={() => void updateGoal(g.id, { current: Math.max(0, g.current - 1) })}><Minus size={16} /></IconButton><IconButton label={`More: ${g.title}`} className="border border-line" onClick={() => void updateGoal(g.id, { current: g.current + 1 })}><Plus size={16} /></IconButton></span>}
          </div>
          <Bar value={ratio} label={`${g.title} progress`} />
          {habit && <p className="mt-2 text-sm text-muted">Counts by itself from your habit “{habit.title}”.</p>}
        </div>
      )}
      {g.steps.length > 0 && g.kind === 'steps' && <ul className="-ml-2">{g.steps.map(s => <li key={s.id} className="flex items-center"><Tick on={s.done} size={22} label={s.title} onToggle={() => toggleStep(g.id, s.id)} /><span className={cx('min-w-0 [overflow-wrap:anywhere]', s.done && 'line-through opacity-70')}>{s.title}</span></li>)}</ul>}
      <div className="mt-auto flex items-center gap-1">
        {g.achievedOn && <span className="text-sm text-muted">Achieved {pretty(g.achievedOn, 'd MMMM')}</span>}
        {byHand && <Button small onClick={() => void setGoalAchieved(g.id, !g.achievedOn)}>{g.achievedOn ? 'Not yet after all' : 'Mark achieved'}</Button>}
        <span className="flex-1" />
        <IconButton label={`Edit ${g.title}`} onClick={onEdit}><Pencil size={16} /></IconButton>
        <IconButton label={`Delete ${g.title}`} onClick={async () => toast('Goal deleted', await deleteGoal(g.id))}><Trash2 size={16} /></IconButton>
      </div>
    </li>
  )
}
const BoardNote = ({ card }: { card: BoardCard }) => {
  const [text, setText] = useAutosave(card.text, t => saveBoardCard({ ...card, text: t }))
  return (
    <li className="mb-4 break-inside-avoid rounded-card p-5 text-ink shadow-[var(--shadow)]" style={{ background: `var(--t-${card.tint})`, rotate: `${(hash(card.id) % 5) * 0.5 - 1}deg` }}>
      <textarea aria-label="Card text" rows={2} value={text} onChange={e => setText(e.target.value)} className="w-full resize-none bg-transparent font-serif text-[28px] leading-[1.12] outline-offset-8 [field-sizing:content]" placeholder="Write it here" />
      <div className="mt-3 flex items-end justify-between gap-2"><TintPicker label="Colour" value={card.tint} onChange={tint => void saveBoardCard({ ...card, text, tint })} options={TINTS.slice(0, 5)} /><IconButton label={`Delete ${card.text}`} className="!text-ink" onClick={async () => toast('Card deleted', await deleteBoardCard(card.id))}><Trash2 size={16} /></IconButton></div>
    </li>
  )
}
export const GoalsPage = () => {
  const views = useGoalViews()
  const cards = [...useTable('boardCards')].sort((a, b) => a.order - b.order)
  const [tab, setTab] = useState<'goals' | 'board'>('goals')
  const [form, setForm] = useState<{ goal?: Goal } | null>(null)
  const done = views.filter(v => v.goal.achievedOn)
  const list = [...views.filter(v => !v.goal.achievedOn), ...done]
  const addCard = () => saveBoardCard({ text: '', tint: TINTS[cards.length % TINTS.length] })
  return (
    <>
      <PageHead title="Goals" sub={`${views.length - done.length} active, ${done.length} achieved`}>
        <Tabs label="Section" value={tab} onChange={setTab} options={[{ value: 'goals', label: 'Goals' }, { value: 'board', label: '2027 board' }]} />
        <Button tone="solid" onClick={() => (tab === 'goals' ? setForm({}) : void addCard())}><Plus size={17} />{tab === 'goals' ? 'New goal' : 'New card'}</Button>
      </PageHead>
      {tab === 'goals' ? (list.length ? <ul className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map(v => <GoalCard key={v.goal.id} {...v} onEdit={() => setForm({ goal: v.goal })} />)}</ul>
        : <div className="card"><Empty art={<Flower species="lily" open height={96} />} title="What would you like to grow?">Add a goal with a number to reach, or a few milestones to tick.</Empty></div>)
        : (cards.length ? <ul className="gap-4 sm:columns-2 lg:columns-3">{cards.map(c => <BoardNote key={c.id} card={c} />)}</ul>
          : <div className="card"><Empty art={<Flower species="cosmos" open height={96} />} title="A board for 2027">Pin the things you want to do better next year.</Empty></div>)}
      {form && <GoalForm goal={form.goal} onClose={() => setForm(null)} />}
    </>
  )
}
