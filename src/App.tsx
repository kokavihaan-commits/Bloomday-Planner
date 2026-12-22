import { useState } from 'react'
import { EventDialog } from './components/EventDialog'
import { ItemDialog } from './components/ItemDialog'
import { BottomBar, Sidebar } from './components/Sidebar'
import { ThemeLayer } from './components/ThemeLayer'
import { cx, PageHead, Toasts } from './components/ui'
import { useProfile } from './data/hooks'
import { Home } from './pages/Home'
import { Onboarding } from './pages/Onboarding'
import { useUI } from './state/ui'

export const App = () => {
  const { page, wide, item, event } = useUI()
  const { onboarded } = useProfile()
  const [arriving, setArriving] = useState(false)
  if (!onboarded) return <><ThemeLayer /><Onboarding onDone={() => { setArriving(true); window.setTimeout(() => setArriving(false), 2500) }} /><Toasts /></>
  return (
    <>
      <ThemeLayer />
      <Sidebar />
      <main className={cx('mx-auto max-w-[1320px] px-3 pb-32 pt-4 transition-[padding] duration-300 sm:px-5 md:pb-8 md:pr-6', wide ? 'md:pl-60' : 'md:pl-24')}>
        {page === 'home' ? <Home arriving={arriving} /> : <PageHead title={page} />}
      </main>
      <BottomBar />
      {item && <ItemDialog key={item.item.key + item.date} {...item} />}
      {event && <EventDialog key={(event.event.id ?? 'new') + event.date} {...event} />}
      <Toasts />
    </>
  )
}
