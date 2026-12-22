import { Lock } from 'lucide-react'
import { Tree } from '../art/Tree'
import { Bar, cx, PageHead } from '../components/ui'
import { useProgress, useTable } from '../data/hooks'
import { useTrophyStats } from '../data/stats'
import { SPECIES, TINTS } from '../data/defaults'
import { bloomColor } from '../art/Flower'
import { pretty } from '../lib/dates'
import { TROPHIES } from '../lib/trophies'

const Medal = ({ i, on }: { i: number; on: boolean }) => (
  <svg viewBox="0 0 64 64" width="60" aria-hidden className={cx(!on && 'opacity-45 grayscale')}>
    <path d="M22 34l-7 26 12-6 5 9 4-27zM42 34l7 26-12-6-5 9-4-27z" fill={`var(--t-${TINTS[i % 9]}-deep)`} />
    {Array.from({ length: 10 }, (_, k) => <ellipse key={k} cx="32" cy="9" rx="6" ry="8" fill={bloomColor(SPECIES[i % 12]!)} stroke="var(--muted)" strokeWidth=".7" transform={`rotate(${k * 36} 32 25)`} />)}
    <circle cx="32" cy="25" r="12.5" fill="#f1cd74" /><circle cx="32" cy="25" r="9" fill="none" stroke="#c99a3a" strokeWidth="1.5" />
    <path d={['M27 25l4 4 7-8', 'M32 19v12M26 25h12', 'M32 18l2 5 5 .4-4 3.4 1.4 5-4.4-2.8-4.4 2.8 1.4-5-4-3.4 5-.4z'][i % 3]} fill="none" stroke="#8a6420" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
export const TrophiesPage = () => {
  const stats = useTrophyStats()
  const have = new Map(useTable('trophies').map(t => [t.id, t.date]))
  const { level, xp } = useProgress()
  const list = TROPHIES.map((t, i) => ({ ...t, i, date: have.get(t.id) })).sort((a, b) => Number(Boolean(b.date)) - Number(Boolean(a.date)))
  return (
    <>
      <PageHead title="Trophies" sub={`${have.size} of ${TROPHIES.length} found`} />
      <div className="card mb-4 flex flex-wrap items-center gap-5 p-5">
        <div className="w-36 overflow-hidden rounded-tile bg-[var(--t-sky)]"><Tree level={level.level} /></div>
        <div className="min-w-52 flex-1"><p className="font-serif text-4xl leading-none">Level {level.level}, {level.name.toLowerCase()}</p><p className="mb-2 mt-1.5 text-muted">{level.size - level.into} XP to the next level. {xp} earned in all.</p><Bar value={level.ratio} label="Progress to the next level" /></div>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {list.map(t => (
          <li key={t.id} className={cx('flex flex-col items-center rounded-card border p-4 text-center', t.date ? 'border-line bg-card shadow-[var(--shadow)]' : 'border-dashed border-line')}>
            <Medal i={t.i} on={Boolean(t.date)} />
            <h2 className="mt-2 text-[22px]">{t.name}</h2><p className="mb-2 text-[13px] text-muted">{t.how}</p>
            <div className="mt-auto w-full text-[13px]">{t.date ? pretty(t.date, 'd MMM yyyy') : <><Bar value={stats[t.stat] / t.target} label={`${t.name} progress`} /><span className="mt-1.5 flex items-center justify-center gap-1 text-muted"><Lock size={12} aria-label="Locked" />{Math.min(t.target, Math.floor(stats[t.stat]))} / {t.target}</span></>}</div>
          </li>
        ))}
      </ul>
    </>
  )
}
