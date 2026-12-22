import { BottomBar, Sidebar } from './components/Sidebar'
import { ThemeLayer } from './components/ThemeLayer'
import { cx, PageHead, Toasts } from './components/ui'
import { useUI } from './state/ui'

export const App = () => {
  const { page, wide } = useUI()
  return (
    <>
      <ThemeLayer />
      <Sidebar />
      <main className={cx('mx-auto max-w-[1320px] px-3 pb-32 pt-4 transition-[padding] duration-300 sm:px-5 md:pb-8 md:pr-6', wide ? 'md:pl-60' : 'md:pl-24')}>
        <PageHead title={page} />
      </main>
      <BottomBar />
      <Toasts />
    </>
  )
}
