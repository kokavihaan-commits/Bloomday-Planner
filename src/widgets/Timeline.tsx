import { Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Card, cx } from '../components/ui'
import { useDay, useSettings, useTable } from '../data/hooks'
import { setItemDone } from '../data/repo'
import { boxOf, layout, occursOn } from '../lib/calendar'
import { fmtRange, fmtTime, fromMin } from '../lib/dates'
import { nowAndNext } from '../lib/schedule'
import { useClock } from '../state/clock'
import { useUI } from '../state/ui'

const FROM = 5 * 60
const TO = 24 * 60
const CHIP = 112

export const Timeline = () => {
  const { today, minute } = useClock()
  const { timeFormat } = useSettings()
  const items = useDay(today)
  const events = useTable('events')
  const box = useRef<HTMLDivElement>(null)
  const { now } = nowAndNext(items, minute)
  const [WIDTH, setWidth] = useState(1100)
  useLayoutEffect(() => {
    const el = box.current!
    const o = new ResizeObserver(() => setWidth(Math.max(1100, el.clientWidth)))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  const px = (m: number): number => ((Math.min(TO, Math.max(FROM, m)) - FROM) / (TO - FROM)) * WIDTH
  const chips = useMemo(() => {
    const all = [
      ...items.filter(i => i.start && !i.skipped).map(item => ({ key: item.key, title: item.title, start: item.start!, end: item.end, item, event: null })),
      ...events.filter(e => e.start && occursOn(e, today)).map(event => ({ key: event.id, title: event.title, start: event.start!, end: event.end, item: null, event })),
    ].map(c => {
      const b = boxOf(c.start, c.end)
      const left = Math.min(px(b.start), WIDTH - CHIP)
      return { ...c, left, width: Math.max(CHIP, px(b.end) - left) - 4 }
    })
    const rows = layout(all.map(c => ({ start: c.left, end: c.left + c.width })))
    return all.map((c, i) => ({ ...c, row: rows[i]!.col }))
  }, [items, events, today, WIDTH])
  const rows = Math.max(1, ...chips.map(c => c.row + 1))
  const height = 118 + rows * 52
  const x = px(minute)
  useEffect(() => { box.current?.scrollTo({ left: x - box.current.clientWidth / 2 }) }, [])
  return (
    <Card title="The day" className="overflow-hidden">
      <div ref={box} tabIndex={0} role="group" aria-label="Day timeline, scrolls sideways" className="thin-scroll relative overflow-x-auto rounded-tile">
        <div className="relative" style={{ width: WIDTH, height }}>
          <svg viewBox={`0 0 ${WIDTH} ${height}`} className="absolute inset-0" aria-hidden>
            <defs><linearGradient id="daysky"><stop offset="0" stopColor="#a9a9cf" /><stop offset=".1" stopColor="#f0cdbd" /><stop offset=".25" stopColor="#c3dfe9" /><stop offset=".5" stopColor="#abd1e5" /><stop offset=".64" stopColor="#f3cda3" /><stop offset=".77" stopColor="#b98a9a" /><stop offset=".9" stopColor="#3f4778" /><stop offset="1" stopColor="#1f294f" /></linearGradient></defs>
            <rect width={WIDTH} height={height} fill="url(#daysky)" />
            {[930, 968, 1002, 1040, 1080, 1116, 950, 1024].map((s, i) => <circle key={s} cx={s} cy={12 + ((i * 23) % 56)} r={1 + (i % 3) * 0.4} fill="#fff" />)}
            <circle cx="470" cy="30" r="17" fill="#fff1bd" /><path d="M1062 18a15 15 0 1 0 10 25 13 13 0 1 1-10-25z" fill="#f7efd2" />
            <g fill="#fff" opacity=".7"><ellipse cx="300" cy="34" rx="34" ry="9" /><circle cx="292" cy="28" r="11" /><circle cx="310" cy="26" r="13" /></g>
            <path d={`M0 ${height - 62}c150-44 260-10 390-22s260-40 400-8 240-22 350-4v96H0z`} fill="#7ea387" /><path d={`M0 ${height - 38}c200-26 380 8 600-8s380-10 540 2v60H0z`} fill="#5f8763" />
          </svg>
          {Array.from({ length: 9 }, (_, i) => FROM + 60 + i * 120).map(m => (
            <span key={m} className="absolute bottom-1.5 -translate-x-1/2 text-xs font-semibold text-white [text-shadow:0_1px_3px_#1c3322]" style={{ left: px(m) }}>{fmtTime(fromMin(m), timeFormat)}</span>
          ))}
          {chips.map(c => (
            <div key={c.key} className={cx('absolute flex h-11 items-center rounded-2xl bg-card text-[13px] text-ink shadow-md', c.key === now && 'outline-[3px] outline-accent', c.item?.kind === 'task' && 'border-2 border-dashed border-muted')} style={{ left: c.left, width: c.width, top: 62 + c.row * 52, ...(c.event && { background: `var(--t-${c.event.color})` }) }}>
              {c.item && (
                <button type="button" role="checkbox" aria-checked={c.item.done} aria-label={`${c.title} done`} onClick={() => void setItemDone(c.item!.key, today, !c.item!.done)} className="grid h-full w-8 shrink-0 place-items-center">
                  <span className={cx('grid size-[18px] place-items-center rounded-full border-2', c.item.done ? 'border-accent bg-accent text-on-accent' : 'border-muted')}>{c.item.done && <Check size={11} strokeWidth={4} />}</span>
                </button>
              )}
              <button type="button" aria-label={`${c.title}, ${fmtRange(c.start, c.end, timeFormat)}`} onClick={() => useUI.setState(c.item ? { item: { item: c.item, date: today } } : { event: { event: c.event!, date: today } })} className={cx('h-full min-w-0 flex-1 pr-2 text-left leading-tight', !c.item && 'pl-3')}>
                <span className={cx('block truncate font-medium', c.item?.done && 'line-through')}>{c.title}</span>
                <span className="block truncate text-[11.5px]">{c.width > 150 ? fmtRange(c.start, c.end, timeFormat) : fmtTime(c.start, timeFormat)}</span>
              </button>
            </div>
          ))}
          {minute >= FROM && (
            <div aria-hidden className="pointer-events-none absolute bottom-6 top-0 w-0.5 bg-[#b8402c]" style={{ left: x }}>
              <span className={cx('absolute top-1.5 rounded-full bg-[#b8402c] px-2 py-0.5 text-xs font-semibold text-white', x > WIDTH - 90 ? 'right-0' : 'left-0')}>{fmtTime(fromMin(minute), timeFormat)}</span>
            </div>
          )}
        </div>
      </div>
      {!chips.length && <p className="mt-3 text-muted">Things with a time land here as the day goes on.</p>}
    </Card>
  )
}
