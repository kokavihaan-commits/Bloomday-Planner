import type { Mood } from '../data/types'

export const MOODS: { value: Mood; label: string; color: string }[] = [
  { value: 1, label: 'Rough', color: '#9aa7c7' }, { value: 2, label: 'Low', color: '#a9c0cc' }, { value: 3, label: 'Okay', color: '#e3cf9a' },
  { value: 4, label: 'Good', color: '#b4cc95' }, { value: 5, label: 'Great', color: '#f1b377' },
]
const MOUTH: Record<Mood, string> = { 1: 'M15 33q9-9 18 0', 2: 'M16 32q8-4 16 0', 3: 'M16 31h16', 4: 'M15 29q9 7 18 0', 5: 'M14 27q10 14 20 0z' }
export const Face = ({ mood, size = 44 }: { mood: Mood; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} className="shrink-0" aria-hidden>
    <path d="M24 3c14 0 21 8 21 21s-8 21-21 21S3 37 3 24 10 3 24 3z" fill={MOODS[mood - 1]!.color} />
    <g fill="none" stroke="#3a2a20" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={MOUTH[mood]} fill={mood === 5 ? '#fff' : 'none'} />
      {mood === 5 ? <path d="M13 20q3-4 6 0M29 20q3-4 6 0" /> : mood === 1 ? <path d="M12 18l6-3M36 18l-6-3M16 22v1.5M32 22v1.5" /> : <path d="M16.5 19v2M31.5 19v2" />}
    </g>
    {mood >= 4 && <g fill="#e2805f" opacity=".45"><circle cx="11" cy="27" r="3" /><circle cx="37" cy="27" r="3" /></g>}
  </svg>
)
