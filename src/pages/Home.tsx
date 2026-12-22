import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useSettings } from '../data/hooks'
import type { WidgetId } from '../data/types'
import { ResetNudge } from './Reset'
import { Balance, Consistency, Orchard } from '../widgets/Growth'
import { Habits } from '../widgets/Habits'
import { Hero } from '../widgets/Hero'
import { Breathe, MoodCard, Sleep } from '../widgets/Mind'
import { GoalsSummary, LibraryShelf, MoneyLeft } from '../widgets/Summaries'
import { Timeline } from '../widgets/Timeline'
import { TodayTasks, TopThree } from '../widgets/Today'
import { Water } from '../widgets/Water'

const SMALL: [WidgetId, () => ReactNode][] = [
  ['water', () => <Water />], ['mood', () => <MoodCard />], ['library', () => <LibraryShelf />], ['consistency', () => <Consistency />], ['sleep', () => <Sleep />],
  ['goals', () => <GoalsSummary />], ['balance', () => <Balance />], ['orchard', () => <Orchard />], ['money', () => <MoneyLeft />], ['breathe', () => <Breathe />],
]

/** On the first visit after onboarding the cards settle into place one after another. */
export const Home = ({ arriving }: { arriving: boolean }) => {
  const { widgets } = useSettings()
  let n = 0
  const Rise = ({ children, className }: { children: ReactNode; className?: string }) => (
    <motion.div className={className} initial={arriving ? { opacity: 0, y: 40, scale: 0.96 } : false} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 17, delay: n++ * 0.11 }}>{children}</motion.div>
  )
  return (
    <div className="space-y-4">
      {Rise({ children: <Hero /> })}
      <ResetNudge />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_minmax(300px,360px)] lg:items-start">
        <div className="contents min-w-0 flex-col gap-4 lg:flex">
          {Rise({ className: 'min-w-0', children: <Habits /> })}
          {widgets.timeline && Rise({ className: 'order-3 min-w-0', children: <Timeline /> })}
        </div>
        <div className="contents min-w-0 flex-col gap-4 lg:flex">
          {widgets.topThree && Rise({ className: 'order-1 min-w-0', children: <TopThree /> })}
          {Rise({ className: 'order-2 min-w-0', children: <TodayTasks /> })}
        </div>
      </div>
      <div className="gap-4 md:columns-2 xl:columns-3">
        {SMALL.filter(([id]) => widgets[id]).map(([id, W]) => <div key={id} className="mb-4 break-inside-avoid">{Rise({ children: W() })}</div>)}
      </div>
    </div>
  )
}
