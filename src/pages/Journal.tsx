import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { useState } from 'react'
import { Face, MOODS } from '../art/Face'
import { cx, IconButton, PageHead, useAutosave } from '../components/ui'
import { useSettings, useTable } from '../data/hooks'
import { saveJournal } from '../data/repo'
import type { ISODate, JournalDay } from '../data/types'
import { addDays, DAY_SHORT, dayOrder, monthOf, pretty, prettyMonth, range, shiftMonth, weekdayOf } from '../lib/dates'
import { useClock } from '../state/clock'
import { MoodPicker } from '../widgets/Mind'

const Page = ({ date, day }: { date: ISODate; day: JournalDay | undefined }) => {
  const [diary, setDiary] = useAutosave(day?.diary ?? '', v => saveJournal(date, { diary: v }))
  const [good, setGood] = useAutosave<[string, string, string]>(day?.good ?? EMPTY_GOOD, v => saveJournal(date, { good: v }))
  return (
    <div className="card min-w-0 p-4 sm:p-8">
      <h2 className="mb-3 text-4xl">{pretty(date)}</h2>
      <MoodPicker date={date} />
      <label className="mt-6 block"><span className="font-serif text-3xl italic">Dear diary,</span>
        <textarea
          value={diary} onChange={e => setDiary(e.target.value)} rows={9} placeholder="Today…"
          className="mt-1 min-h-[324px] w-full resize-none bg-transparent px-1 text-[16px] leading-9 outline-offset-4 [field-sizing:content]"
          style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 35px, var(--line) 35px 36px)', backgroundAttachment: 'local' }}
        />
      </label>
      <fieldset className="mt-6">
        <legend className="mb-1 font-serif text-3xl">Three good things</legend>
        {good.map((g, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-line"><span aria-hidden className="w-5 font-serif text-2xl text-accent-ink">{i + 1}</span><input aria-label={`Good thing ${i + 1}`} value={g} onChange={e => setGood(good.map((x, k) => (k === i ? e.target.value : x)) as [string, string, string])} className="min-h-12 min-w-0 flex-1 bg-transparent px-1 text-[16px]" placeholder={['Something small', 'Someone kind', 'Something you did'][i]} /></div>
        ))}
      </fieldset>
      <p className="mt-4 text-sm text-muted">Saved as you write.</p>
    </div>
  )
}
const EMPTY_GOOD: [string, string, string] = ['', '', '']

export const JournalPage = () => {
  const { today } = useClock()
  const { weekStart } = useSettings()
  const days = useTable('journal')
  const [picked, setPicked] = useState<ISODate | null>(null) // null follows today, even past midnight
  const date = picked ?? today
  const [month, setMonth] = useState(monthOf(today))
  const [q, setQ] = useState('')
  const by = new Map(days.map(d => [d.date, d]))
  const first = `${month}-01`
  const all = range(first, addDays(shiftMonth(first, 1), -1))
  const blanks = dayOrder(weekStart).indexOf(weekdayOf(first))
  const words = q.trim().toLowerCase()
  const text = (d: JournalDay): string => [d.diary, ...d.good].filter(x => x.trim()).join(' ')
  const past = days.filter(d => text(d) && (!words || `${text(d)} ${d.mood ? MOODS[d.mood - 1]!.label : ''} ${pretty(d.date, 'd MMMM yyyy')}`.toLowerCase().includes(words))).sort((a, b) => b.date.localeCompare(a.date))
  const open = (d: ISODate): void => { setPicked(d === today ? null : d); window.scrollTo({ top: 0 }) }
  return (
    <>
      <PageHead title="Journal" />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <Page key={date} date={date} day={by.get(date)} />
        <div className="min-w-0 space-y-4">
          <section aria-label="Moods this month" className="card p-5">
            <header className="mb-2 flex items-center justify-between"><h2 className="text-2xl">{prettyMonth(month)}</h2><span className="flex"><IconButton label="Month before" onClick={() => setMonth(monthOf(shiftMonth(first, -1)))}><ChevronLeft size={18} /></IconButton><IconButton label="Month after" disabled={month >= monthOf(today)} onClick={() => setMonth(monthOf(shiftMonth(first, 1)))}><ChevronRight size={18} /></IconButton></span></header>
            <div className="grid grid-cols-7 place-items-center gap-y-1 text-[12px] [&>button]:max-w-full text-muted">
              {dayOrder(weekStart).map(d => <span key={d}>{DAY_SHORT[d][0]}</span>)}
              {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
              {all.map(d => {
                const mood = by.get(d)?.mood
                return <button key={d} type="button" disabled={d > today} onClick={() => open(d)} aria-label={`${pretty(d, 'd MMMM')}${mood ? `, ${MOODS[mood - 1]!.label}` : ''}`} aria-current={d === date ? 'date' : undefined} className={cx('grid aspect-square w-9 place-items-center rounded-full text-[13px] font-medium', mood ? 'text-[#3a2a20]' : 'bg-inset text-ink', d === date && 'outline-2 outline-offset-2 outline-accent-ink')} style={mood ? { background: MOODS[mood - 1]!.color } : undefined}>{Number(d.slice(8))}</button>
              })}
            </div>
          </section>
          <section aria-label="Past pages" className="card p-5">
            <h2 className="mb-2 text-2xl">Past pages</h2>
            <label className="relative block"><Search size={17} className="absolute left-3.5 top-3.5 text-muted" aria-hidden /><input type="search" aria-label="Search your journal" className="field !pl-10" value={q} placeholder="Search your journal" onChange={e => setQ(e.target.value)} /></label>
            <ul className="thin-scroll mt-3 max-h-[420px] space-y-1 overflow-y-auto">
              {past.map(d => <li key={d.date}><button type="button" onClick={() => open(d.date)} className="flex w-full items-start gap-2.5 rounded-2xl p-2 text-left hover:bg-inset">{d.mood ? <Face mood={d.mood} size={26} /> : <span className="size-[26px] shrink-0 rounded-full bg-inset" />}<span className="min-w-0"><span className="block text-sm font-medium">{pretty(d.date, 'd MMMM yyyy')}</span><span className="line-clamp-2 text-sm text-muted">{text(d)}</span></span></button></li>)}
            </ul>
            {!past.length && <p className="mt-3 text-sm text-muted">{words ? 'No page has those words.' : 'Pages you write will gather here.'}</p>}
          </section>
        </div>
      </div>
    </>
  )
}
