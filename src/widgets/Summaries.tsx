import { ChevronRight } from 'lucide-react'
import { Cat, Cover, Plank, Spine } from '../art/Books'
import { Flower } from '../art/Flower'
import { Bar, Card, Ring } from '../components/ui'
import { useSettings, useTable } from '../data/hooks'
import type { Goal } from '../data/types'
import { addDays, daysBetween, monthOf, prettyMonth, shiftMonth } from '../lib/dates'
import { goalCurrent, goalRatio } from '../lib/habits'
import { fmtMoney, summarise } from '../lib/money'
import { useClock } from '../state/clock'
import type { Page } from '../state/ui'

const More = ({ page, label }: { page: Page; label: string }) => <a href={`#/${page}`} aria-label={`Open ${label}`} className="flex min-h-10 items-center text-sm font-medium text-accent-ink">Open<ChevronRight size={16} /></a>

export const LibraryShelf = () => {
  const books = useTable('books')
  const reading = books.filter(b => !b.finishedOn).sort((a, b) => b.createdAt - a.createdAt).slice(0, 2)
  const done = books.filter(b => b.finishedOn).sort((a, b) => b.createdAt - a.createdAt).slice(0, [7, 5, 3][reading.length])
  return (
    <Card title="Library" action={<More page="library" label="Library" />}>
      <div className="overflow-hidden rounded-tile bg-[var(--t-tan)] px-3 pt-4">
        <div className="flex h-40 items-end justify-between gap-2 overflow-hidden">
          <div className="flex items-end gap-2">{reading.map(b => <Cover key={b.id} book={b} width={86} />)}<div className="flex items-end">{done.map(b => <Spine key={b.id} book={b} />)}</div></div>
          {books.length < 4 && <Cat />}
        </div>
        <div className="-mx-3"><Plank /></div>
      </div>
      <p className="mt-3 text-sm text-muted">{reading[0] ? `${reading[0].title}, page ${reading[0].page} of ${reading[0].pages}` : books.length ? 'Nothing open right now.' : 'An empty shelf and a patient cat. Add your first book.'}</p>
    </Card>
  )
}

export const useMoney = () => {
  const { currency, monthlyBudget } = useSettings()
  const { today } = useClock()
  const list = useTable('expenses').filter(e => monthOf(e.date) === monthOf(today))
  const sum = summarise(list, currency)
  const left = monthlyBudget === null ? null : Math.round((monthlyBudget - sum.spent) * 100) / 100
  const days = daysBetween(today, addDays(shiftMonth(`${monthOf(today)}-01`, 1), -1)) + 1
  const line = left === null ? `${fmtMoney(sum.spent, currency)} spent so far this month.`
    : left < 0 ? 'A little over this month. Next month starts fresh.'
      : days === 1 ? 'Last day of the month. Nicely done.' : `About ${fmtMoney(Math.floor(left / days), currency)} a day for the next ${days} days.`
  return { ...sum, left, line, currency, budget: monthlyBudget }
}
export const MoneyLeft = () => {
  const m = useMoney()
  return (
    <Card title="Money left" action={<More page="money" label="Money" />}>
      <p className="font-serif text-6xl leading-none [overflow-wrap:anywhere]">{m.left === null ? fmtMoney(m.spent, m.currency) : fmtMoney(m.left, m.currency)}</p>
      <p className="mb-3 mt-2 text-muted">{m.line}</p>
      {m.budget ? <Bar value={Math.max(0, (m.left ?? 0) / m.budget)} label="Budget left" /> : <a href="#/settings" className="text-sm font-medium text-accent-ink underline">Set a monthly budget</a>}
    </Card>
  )
}

export const useGoalViews = (): { goal: Goal; current: number; ratio: number }[] => {
  const habits = useTable('habits')
  const logs = useTable('habitLog')
  return [...useTable('goals')].sort((a, b) => a.order - b.order).map(goal => {
    const current = goalCurrent(goal, habits, logs)
    return { goal, current, ratio: goalRatio(goal, current) }
  })
}
export const GoalsSummary = () => {
  const goals = useGoalViews()
  const active = goals.filter(g => !g.goal.achievedOn)
  return (
    <Card title="Goals" action={<More page="goals" label="Goals" />}>
      {active.length ? (
        <ul className="space-y-2.5">
          {active.slice(0, 4).map(({ goal, ratio }) => (
            <li key={goal.id} className="flex items-center gap-3"><Ring value={ratio} size={42} stroke={4}><span className="text-[11px] font-semibold">{Math.round(ratio * 100)}%</span></Ring><span className="min-w-0"><span className="block leading-snug [overflow-wrap:anywhere]">{goal.title}</span>{goal.month && <span className="text-[13px] text-muted">{prettyMonth(goal.month)}</span>}</span></li>
          ))}
        </ul>
      ) : <div className="flex items-center gap-3 text-muted"><Flower species="lily" open={goals.length > 0} height={64} /><p>{goals.length ? 'Everything here is achieved. What next?' : 'No goals yet. Plant one when you are ready.'}</p></div>}
      {active.length > 4 && <p className="mt-2 text-sm text-muted">and {active.length - 4} more</p>}
    </Card>
  )
}
