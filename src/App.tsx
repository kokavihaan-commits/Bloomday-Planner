import { useEffect, useState, type ReactNode } from 'react'
import { EventDialog } from './components/EventDialog'
import { ItemDialog } from './components/ItemDialog'
import { QuickCapture } from './components/QuickCapture'
import { BottomBar, Sidebar } from './components/Sidebar'
import { ThemeLayer } from './components/ThemeLayer'
import { cx, Toasts } from './components/ui'
import { useProfile } from './data/hooks'
import { CalendarPage } from './pages/Calendar'
import { Home } from './pages/Home'
import { Onboarding } from './pages/Onboarding'
import { TrophiesPage } from './pages/Trophies'
import { TrophyWatcher } from './data/stats'
import { GoalsPage } from './pages/Goals'
import { JournalPage } from './pages/Journal'
import { LibraryPage } from './pages/Library'
import { MoneyPage } from './pages/Money'
import { NotesPage } from './pages/Notes'
import { ResetPage } from './pages/Reset'
import { SettingsPage } from './pages/Settings'
import { VisionPage } from './pages/Vision'
import { useUI, type Page } from './state/ui'

const PAGES: Record<Exclude<Page, 'home'>, ReactNode> = {
  calendar: <CalendarPage />, goals: <GoalsPage />, journal: <JournalPage />, library: <LibraryPage />, money: <MoneyPage />,
  vision: <VisionPage />, notes: <NotesPage />, reset: <ResetPage />, trophies: <TrophiesPage />, settings: <SettingsPage />,
}

export const App = () => {
  const { page, wide, item, event, capture } = useUI()
  const { onboarded } = useProfile()
  const [arriving, setArriving] = useState(false)
  // Asks the browser not to clear the planner when the disk runs low.
  useEffect(() => { if (onboarded) void navigator.storage?.persist?.() }, [onboarded])
  useEffect(() => {
    const key = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k' && onboarded) {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) useUI.setState({ capture: true })
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onboarded])
  if (!onboarded) return <><ThemeLayer /><Onboarding onDone={() => { setArriving(true); window.setTimeout(() => setArriving(false), 2500) }} /><Toasts /></>
  return (
    <>
      <ThemeLayer />
      <Sidebar />
      <main className={cx('mx-auto max-w-[1320px] px-3 pb-32 pt-4 transition-[padding] duration-300 sm:px-5 md:pb-8 md:pr-6', wide ? 'md:pl-60' : 'md:pl-24')}>
        {page === 'home' ? <Home arriving={arriving} /> : PAGES[page]}
      </main>
      <BottomBar />
      {item && <ItemDialog key={item.item.key + item.date} {...item} />}
      {event && <EventDialog key={(event.event.id ?? 'new') + event.date} {...event} />}
      <TrophyWatcher />
      {capture && <QuickCapture />}
      <Toasts />
    </>
  )
}
