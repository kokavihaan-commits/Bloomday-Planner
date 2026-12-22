import {
  BookOpen, CalendarDays, ChevronsLeft, ChevronsRight, Ellipsis, House, Image, NotebookPen, Plus, RefreshCcw, Settings, StickyNote, Target, Trophy, Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { APP_NAME } from '../config'
import { useProgress } from '../data/hooks'
import { go, useUI, type Page } from '../state/ui'
import { cx, Dialog, IconButton, Ring } from './ui'

const NAV: { page: Page; label: string; icon: LucideIcon }[] = [
  { page: 'home', label: 'Home', icon: House },
  { page: 'calendar', label: 'Calendar', icon: CalendarDays },
  { page: 'goals', label: 'Goals', icon: Target },
  { page: 'journal', label: 'Journal', icon: NotebookPen },
  { page: 'library', label: 'Library', icon: BookOpen },
  { page: 'money', label: 'Money', icon: Wallet },
  { page: 'vision', label: 'Vision board', icon: Image },
  { page: 'notes', label: 'Notes', icon: StickyNote },
  { page: 'reset', label: 'Weekly reset', icon: RefreshCcw },
  { page: 'trophies', label: 'Trophies', icon: Trophy },
]
const SETTINGS = { page: 'settings' as const, label: 'Settings', icon: Settings }

const LevelRing = ({ size }: { size: number }) => {
  const { level } = useProgress()
  return (
    <Ring value={level.ratio} size={size} stroke={4}>
      <span className="font-serif text-lg leading-none">{level.level}</span>
      <span className="sr-only">Level {level.level}, {level.into} of {level.size} XP</span>
    </Ring>
  )
}

export const Sidebar = () => {
  const { page, wide, set } = useUI()
  const { level } = useProgress()
  const Item = ({ page: p, label, icon: Icon }: (typeof NAV)[number]) => (
    <a
      href={`#/${p}`} aria-label={label} title={wide ? undefined : label} aria-current={p === page ? 'page' : undefined}
      className={cx('flex h-10 items-center gap-3 rounded-full px-[11px] text-sm font-medium transition', p === page ? 'bg-accent text-on-accent' : 'text-muted hover:bg-inset hover:text-ink')}
    >
      <Icon size={18} className="shrink-0" />{wide && <span className="truncate">{label}</span>}
    </a>
  )
  return (
    <nav aria-label="Main" className={cx('card thin-scroll fixed bottom-4 left-4 top-4 z-30 hidden flex-col gap-1 overflow-y-auto overflow-x-hidden p-2 transition-[width] duration-300 md:flex', wide ? 'w-52' : 'w-[58px]')}>
      <div className="flex shrink-0 items-center">
        <IconButton label={wide ? 'Collapse menu' : 'Expand menu'} aria-expanded={wide} onClick={() => set({ wide: !wide })}>
          {wide ? <ChevronsLeft size={18} /> : <ChevronsRight size={18} />}
        </IconButton>
        {wide && <span className="font-serif text-2xl">{APP_NAME}</span>}
      </div>
      <button
        type="button" aria-label="Quick capture" title="Quick capture (Ctrl or Cmd + K)" onClick={() => set({ capture: true })}
        className="mb-1 flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-accent text-sm font-medium text-on-accent transition hover:brightness-110"
      ><Plus size={20} />{wide && 'Quick capture'}</button>
      {NAV.map(n => <Item key={n.page} {...n} />)}
      <div className="mt-auto flex shrink-0 flex-col gap-1 pt-2">
        <Item {...SETTINGS} />
        <a href="#/trophies" title="Your level" className="flex items-center gap-3 rounded-full text-sm">
          <LevelRing size={40} />{wide && <span className="min-w-0"><span className="block truncate font-medium">{level.name}</span><span className="text-muted">{level.into} / {level.size} XP</span></span>}
        </a>
      </div>
    </nav>
  )
}

export const BottomBar = () => {
  const { page, set } = useUI()
  const [more, setMore] = useState(false)
  const main = NAV.filter(n => ['home', 'calendar', 'journal'].includes(n.page))
  const rest = [...NAV.filter(n => !main.includes(n)), SETTINGS]
  const cell = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-medium'
  const link = (n: (typeof NAV)[number]) => (
    <a key={n.page} href={`#/${n.page}`} aria-current={n.page === page ? 'page' : undefined} className={cx(cell, n.page === page ? 'text-accent-ink' : 'text-muted')}>
      <n.icon size={21} strokeWidth={n.page === page ? 2.5 : 2} />{n.label}
    </a>
  )
  return (
    <>
      <nav aria-label="Main" className="card fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 flex items-center px-1 md:hidden">
        {link(main[0]!)}{link(main[1]!)}
        <button type="button" aria-label="Quick capture" onClick={() => set({ capture: true })} className="mx-1 grid size-12 place-items-center rounded-full bg-accent text-on-accent"><Plus size={24} /></button>
        {link(main[2]!)}
        <button type="button" onClick={() => setMore(true)} className={cx(cell, rest.some(r => r.page === page) ? 'text-accent-ink' : 'text-muted')}><Ellipsis size={21} />More</button>
      </nav>
      {more && (
        <Dialog title="More" onClose={() => setMore(false)}>
          <div className="grid grid-cols-3 gap-2">
            {rest.map(n => (
              <button key={n.page} type="button" onClick={() => { setMore(false); go(n.page) }} className={cx('flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-tile text-sm', n.page === page ? 'bg-accent text-on-accent' : 'bg-inset')}>
                <n.icon size={21} />{n.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3"><LevelRing size={44} /><span className="text-muted">Your level and XP</span></div>
        </Dialog>
      )}
    </>
  )
}
