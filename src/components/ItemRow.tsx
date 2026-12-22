import { Repeat } from 'lucide-react'
import { useSettings } from '../data/hooks'
import { setBlockStatus, setItemDone } from '../data/repo'
import type { ISODate } from '../data/types'
import { fmtRange, pretty } from '../lib/dates'
import type { DayItem } from '../lib/schedule'
import { useUI } from '../state/ui'
import { Button, cx, Tick } from './ui'

export const ItemRow = ({ item, date, badge }: { item: DayItem; date: ISODate; badge?: 'Now' | 'Next' }) => {
  const { timeFormat } = useSettings()
  const open = (): void => useUI.setState({ item: { item, date } })
  if (item.skipped) {
    return (
      <li className="flex items-center gap-2 py-0.5 pl-3 text-muted">
        <button type="button" onClick={open} className="min-w-0 flex-1 truncate text-left line-through">{item.title}</button>
        <Button small tone="ghost" onClick={() => void setBlockStatus(item.id, date, 'open')}>Bring back</Button>
      </li>
    )
  }
  return (
    <li className={cx('flex items-center gap-1 rounded-2xl pr-3 transition', badge === 'Now' && 'bg-[var(--t-peach)]')}>
      <Tick on={item.done} label={`${item.title} done`} onToggle={() => setItemDone(item.key, date, !item.done)} />
      <button type="button" onClick={open} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left">
        <span className="min-w-0 flex-1 py-1 leading-snug">
          <span className={cx('[overflow-wrap:anywhere]', item.done && 'line-through opacity-70')}>{item.title}</span>
          {item.kind === 'block' && <Repeat size={12} aria-label="Repeats weekly" className="ml-1.5 inline -translate-y-px opacity-70" />}
          <span className={cx('block text-[13px]', badge !== 'Now' && 'text-muted')}>{item.from ? `From ${pretty(item.from, 'd MMMM')}` : fmtRange(item.start, item.end, timeFormat)}</span>
        </span>
        {badge && <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-semibold', badge === 'Now' ? 'bg-ink text-bg' : 'border border-line text-muted')}>{badge}</span>}
      </button>
    </li>
  )
}
