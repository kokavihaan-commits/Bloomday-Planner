import { Bus, ChevronLeft, ChevronRight, Coffee, Gift, HeartPulse, House, Leaf, Pencil, Plus, Popcorn, Receipt, ReceiptText, Shirt, ShoppingBasket, BookOpen, Trash2, Utensils, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Bar, Button, Card, Dialog, IconButton, PageHead, SelectField, TextField } from '../components/ui'
import { TINTS } from '../data/defaults'
import { useSettings, useTable } from '../data/hooks'
import { addExpense, addQuickBuy, deleteExpense, deleteQuickBuy, logNoSpend } from '../data/repo'
import type { Expense } from '../data/types'
import { CATEGORIES, guessCategory } from '../lib/capture'
import { monthOf, pretty, prettyMonth, shiftMonth } from '../lib/dates'
import { fmtMoney, summarise } from '../lib/money'
import { APP_NAME } from '../config'
import { useClock } from '../state/clock'
import { toast } from '../state/ui'
import { useMoney } from '../widgets/Summaries'

const ICONS: Record<string, LucideIcon> = { Groceries: ShoppingBasket, 'Eating out': Utensils, Coffee, Transport: Bus, Home: House, Bills: ReceiptText, Health: HeartPulse, Fun: Popcorn, Clothes: Shirt, Books: BookOpen, Gifts: Gift }
const CatIcon = ({ name, size = 17 }: { name: string; size?: number }) => { const I = ICONS[name] ?? Receipt; return <I size={size} aria-hidden /> }
const tintOf = (c: string): string => `var(--t-${TINTS[Math.max(0, (CATEGORIES as readonly string[]).indexOf(c)) % 9]})`

const PurchaseFields = ({ onSave, button, withDate }: { onSave: (p: { title: string; amount: number; category: string; date: string }) => unknown; button: string; withDate?: boolean }) => {
  const { today } = useClock()
  const { currency } = useSettings()
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [cat, setCat] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(null)
  const category = cat ?? guessCategory(title)
  const ok = title.trim() !== '' && Number(amount) > 0
  return (
    <form className="grid grid-cols-2 gap-3" onSubmit={e => { e.preventDefault(); if (ok) { void onSave({ title: title.trim(), amount: Math.round(Number(amount) * 100) / 100, category, date: date || today }); setTitle(''); setAmount(''); setCat(null) } }}>
      <div className="col-span-2"><TextField label="What was it?" value={title} maxLength={60} placeholder="Groceries" onChange={e => setTitle(e.target.value)} /></div>
      <TextField label={`Amount in ${currency}`} type="number" inputMode="decimal" min={0} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} />
      <SelectField label="Category" value={category} onChange={setCat} options={CATEGORIES.map(c => ({ value: c as string, label: c }))} />
      {withDate && <TextField label="Day" type="date" max={today} value={date ?? today} onChange={e => setDate(e.target.value)} />}
      <div className="flex items-end"><Button type="submit" tone="solid" disabled={!ok} className="w-full">{button}</Button></div>
    </form>
  )
}
const Slip = ({ list, month, total }: { list: Expense[]; month: string; total: string }) => (
  <section aria-label="Receipt" className="mx-auto w-full max-w-sm drop-shadow-lg">
    <div aria-hidden className="mx-[-8px] h-3 rounded-full bg-[#4a3529]" />
    <div className="-mt-1.5 overflow-hidden bg-[#fffdf7] px-5 pb-9 pt-5 text-[#3a2a20]" style={{ clipPath: `polygon(0 0,100% 0,100% calc(100% - 10px),${Array.from({ length: 23 }, (_, i) => `${100 - ((i + 0.5) * 100) / 23}% ${i % 2 ? 'calc(100% - 10px)' : '100%'}`).join(',')},0 calc(100% - 10px))` }}>
      <p className="text-center font-serif text-3xl leading-none">{APP_NAME}</p><p className="mb-3 mt-1 border-b border-dashed border-[#a08c7a] pb-3 text-center text-sm">{prettyMonth(month)}</p>
      <ul className="thin-scroll max-h-[440px] overflow-y-auto">
        <AnimatePresence initial={false}>
          {list.map(e => (
            <motion.li key={e.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }} className="overflow-hidden">
              <div className="flex items-center gap-2 py-1">
                <CatIcon name={e.noSpend ? '' : e.category} size={16} /><span className="min-w-0 flex-1 leading-tight [overflow-wrap:anywhere]">{e.title}<span className="block text-xs text-[#6e5a4b]">{pretty(e.date, 'EEE d')}</span></span>
                <span className="tabular-nums">{e.noSpend ? <Leaf size={16} aria-label="No-spend day" /> : fmtMoney(e.amount, e.currency)}</span>
                <IconButton label={`Remove ${e.title}, ${pretty(e.date, 'd MMMM')}`} className="!size-8 !text-[#6e5a4b] hover:!bg-black/5" onClick={async () => toast('Entry removed', await deleteExpense(e.id))}><Trash2 size={14} /></IconButton>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!list.length && <p className="py-6 text-center text-[#6e5a4b]">Nothing printed yet this month.</p>}
      <p className="mt-2 flex justify-between border-t border-dashed border-[#a08c7a] pt-3 text-lg font-semibold"><span>Total</span><span className="tabular-nums">{total}</span></p>
    </div>
  </section>
)
export const MoneyPage = () => {
  const { today } = useClock()
  const m = useMoney()
  const all = useTable('expenses')
  const quick = useTable('quickBuys')
  const [month, setMonth] = useState(monthOf(today))
  const [editing, setEditing] = useState(false)
  const list = all.filter(e => monthOf(e.date) === month).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  const sum = summarise(list, m.currency)
  const noneToday = all.some(e => e.date === today && e.noSpend)
  const spentToday = all.some(e => e.date === today && !e.noSpend)
  const add = async (p: { title: string; amount: number; category: string; date?: string }): Promise<void> => {
    const id = await addExpense({ ...p, currency: m.currency })
    toast(`${p.title}, ${fmtMoney(p.amount, m.currency)}`, () => deleteExpense(id))
  }
  return (
    <>
      <PageHead title="Money" />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-4">
          <section aria-label="Left this month" className="card p-6">
            <p className="font-serif text-[clamp(72px,14vw,148px)] leading-[.9] [overflow-wrap:anywhere]">{fmtMoney(m.left ?? m.spent, m.currency)}</p>
            <p className="mt-2 text-lg">{m.left === null ? 'spent this month' : 'left this month'}</p><p className="mb-4 text-muted">{m.left === null ? 'Set a monthly budget to see what is left.' : m.line}</p>
            {m.budget ? <Bar value={Math.max(0, (m.left ?? 0) / m.budget)} label="Budget left" /> : <a href="#/settings" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-on-accent">Set a budget in Settings</a>}
          </section>
          <Card title="One tap" action={<Button small tone="ghost" onClick={() => setEditing(true)}><Pencil size={14} />Edit buttons</Button>}>
            <div className="flex flex-wrap gap-2">
              {quick.map(q => <button key={q.id} type="button" onClick={() => void add({ title: q.title, amount: q.amount, category: q.category })} className="flex min-h-12 items-center gap-2 rounded-full px-4 font-medium text-ink transition active:scale-95" style={{ background: tintOf(q.category) }}><CatIcon name={q.category} />{q.title}<span className="font-normal">{fmtMoney(q.amount, m.currency)}</span></button>)}
              <Button className="min-h-12" disabled={noneToday || spentToday} onClick={() => { void logNoSpend(); toast('A no-spend day. Lovely.') }}><Leaf size={17} />{noneToday ? 'Nothing spent today' : 'Nothing today'}</Button>
            </div>
            {spentToday && <p className="mt-3 text-sm text-muted">“Nothing today” comes back tomorrow, since you bought something today.</p>}
            {!quick.length && <p className="mt-3 text-sm text-muted">Buy the same thing often? Make it a button.</p>}
          </Card>
          <Card title="Add a purchase"><PurchaseFields withDate button="Add purchase" onSave={add} /></Card>
          <Card title="Month by month" action={<span className="flex items-center"><IconButton label="Month before" onClick={() => setMonth(monthOf(shiftMonth(`${month}-01`, -1)))}><ChevronLeft size={18} /></IconButton><span className="min-w-24 text-center text-sm font-medium">{prettyMonth(month, 'MMM yyyy')}</span><IconButton label="Month after" disabled={month >= monthOf(today)} onClick={() => setMonth(monthOf(shiftMonth(`${month}-01`, 1)))}><ChevronRight size={18} /></IconButton></span>}>
            {sum.byCategory.length ? <ul className="space-y-3">{sum.byCategory.map(([c, n]) => <li key={c}><div className="mb-1 flex items-center gap-2"><CatIcon name={c} /><span className="flex-1">{c}</span><span className="tabular-nums">{fmtMoney(n, m.currency)}</span></div><Bar value={n / sum.byCategory[0]![1]} label={c} color={tintOf(c).replace(')', '-deep)')} /></li>)}</ul> : <p className="text-muted">No spending recorded in {prettyMonth(month)}.</p>}
            {sum.other > 0 && <p className="mt-3 text-sm text-muted">{sum.other} {sum.other === 1 ? 'purchase' : 'purchases'} in another currency {sum.other === 1 ? 'is' : 'are'} on the receipt but not in these totals.</p>}
          </Card>
        </div>
        <Slip list={list} month={month} total={fmtMoney(sum.spent, m.currency)} />
      </div>
      {editing && (
        <Dialog title="One-tap buttons" onClose={() => setEditing(false)}>
          <ul className="mb-4 space-y-1">{quick.map(q => <li key={q.id} className="flex items-center gap-2 rounded-2xl bg-inset py-1 pl-4 pr-1"><CatIcon name={q.category} /><span className="flex-1">{q.title}</span>{fmtMoney(q.amount, m.currency)}<IconButton label={`Remove button ${q.title}`} onClick={() => void deleteQuickBuy(q.id)}><Trash2 size={16} /></IconButton></li>)}</ul>
          <PurchaseFields button="Add button" onSave={p => addQuickBuy({ title: p.title, amount: p.amount, category: p.category })} />
          <p className="mt-3 flex items-center gap-1 text-sm text-muted"><Plus size={14} />Tapping a button logs it straight away.</p>
        </Dialog>
      )}
    </>
  )
}
