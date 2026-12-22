import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Species } from '../data/types'

const ring = (n: number, el: (i: number) => ReactNode, turn = 0): ReactNode =>
  Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${turn + (i * 360) / n} 30 28)`}>{el(i)}</g>)

const HEADS: Record<Species, { bud: string; head: ReactNode }> = {
  poppy: {
    bud: '#cf5a45',
    head: <>{ring(4, i => <path d="M30 28C12 24 12 4 30 5s18 19 0 23z" fill={i % 2 ? '#d9644c' : '#c94f3c'} />, 45)}<circle cx="30" cy="28" r="6" fill="#3d2b2f" />{ring(8, () => <circle cx="30" cy="20" r="1.1" fill="#3d2b2f" />)}</>,
  },
  daisy: { bud: '#fff8ea', head: <>{ring(13, () => <ellipse cx="30" cy="14" rx="3.6" ry="11" fill="#fffaf0" stroke="#e8dcc6" strokeWidth=".5" />)}<circle cx="30" cy="28" r="7" fill="#eebc4e" /><circle cx="28.5" cy="26.5" r="3" fill="#f6d27c" /></> },
  tulip: { bud: '#dc7f8e', head: <><path d="M14 14c6 2 9 6 9 6s2-10 7-14c5 4 7 14 7 14s3-4 9-6c2 18-4 30-16 30S12 32 14 14z" fill="#dd7c8d" /><path d="M30 6c5 4 7 14 7 22s-3 14-7 16c-4-2-7-8-7-16s2-18 7-22z" fill="#eb9aa6" /></> },
  bluebell: {
    bud: '#7d86cf',
    head: <><path d="M30 60C30 30 28 12 12 10" fill="none" stroke="#6b8a5c" strokeWidth="2.4" />{([[12, 12], [20, 20], [30, 26], [18, 34], [38, 40]] as const).map(([x, y], i) => <path key={i} d={`M${x - 5} ${y}c0-6 10-6 10 0l2 9-3.5-2-3.5 3-3.5-3-3.5 2z`} fill={i % 2 ? '#8d95da' : '#747dc6'} />)}</>,
  },
  sunflower: { bud: '#edb53f', head: <>{ring(16, i => <path d="M30 28c-6-9-4-18 0-25 4 7 6 16 0 25z" fill={i % 2 ? '#f2be46' : '#e5a530'} />)}<circle cx="30" cy="28" r="10.5" fill="#6d452b" />{ring(9, () => <circle cx="30" cy="21" r="1.2" fill="#a36c3e" />)}<circle cx="30" cy="28" r="4" fill="#87583a" /></> },
  lavender: { bud: '#9a83c9', head: <>{Array.from({ length: 7 }, (_, i) => <g key={i} fill={i % 2 ? '#a28dd2' : '#8a72bd'}><ellipse cx={24} cy={8 + i * 7} rx="5.4" ry="3.8" transform={`rotate(28 24 ${8 + i * 7})`} /><ellipse cx={36} cy={8 + i * 7} rx="5.4" ry="3.8" transform={`rotate(-28 36 ${8 + i * 7})`} /></g>)}<ellipse cx="30" cy="3" rx="3.4" ry="4.6" fill="#b3a0dd" /></> },
  cosmos: { bud: '#d98bb4', head: <>{ring(8, i => <path d="M30 28c-9-8-9-18-6-23l3 2 3-3 3 3 3-2c3 5 3 15-6 23z" fill={i % 2 ? '#e6a3c5' : '#d987b1'} />)}<circle cx="30" cy="28" r="5" fill="#f0c257" /></> },
  cornflower: { bud: '#4f7ac2', head: <>{ring(9, i => <path d="M30 28L22 8l5 3 3-7 3 7 5-3z" fill={i % 2 ? '#6a94d8' : '#4d77be'} />)}{ring(7, () => <circle cx="30" cy="22" r="2.2" fill="#5b4a94" />)}</> },
  marigold: { bud: '#e28f35', head: <>{ring(12, () => <circle cx="30" cy="13" r="6" fill="#dd8230" />)}{ring(9, () => <circle cx="30" cy="18" r="5.4" fill="#ec9e41" />, 15)}{ring(6, () => <circle cx="30" cy="23" r="4.2" fill="#f5b95c" />)}<circle cx="30" cy="28" r="3.4" fill="#cf7527" /></> },
  lily: { bud: '#f3c9a8', head: <>{ring(6, i => <path d="M30 28c-9-7-8-18 0-26 8 8 9 19 0 26z" fill={i % 2 ? '#fbe4d0' : '#f1bd9b'} stroke="#e2a27d" strokeWidth=".6" />)}{ring(5, () => <><path d="M30 28V17" stroke="#c98652" strokeWidth="1" /><ellipse cx="30" cy="16" rx="1.2" ry="2.2" fill="#a4532c" /></>, 12)}</> },
  forgetmenot: {
    bud: '#83b4dd',
    head: <>{([[20, 16, 1], [39, 13, 0.92], [30, 28, 1.1], [14, 33, 0.8], [46, 31, 0.85]] as const).map(([x, y, s], i) => <g key={i} transform={`translate(${x - 30 * s} ${y - 28 * s}) scale(${s})`}>{ring(5, () => <circle cx="30" cy="21.5" r="4.8" fill={i % 2 ? '#9cc7e8' : '#7dafda'} />)}<circle cx="30" cy="28" r="2.7" fill="#f6d46f" /></g>)}</>,
  },
  peony: { bud: '#e39aa9', head: <>{ring(8, () => <circle cx="30" cy="15" r="9" fill="#dd8c9e" />)}{ring(6, () => <circle cx="30" cy="19" r="7.4" fill="#eaa9b6" />, 20)}{ring(5, () => <circle cx="30" cy="23.5" r="5.4" fill="#f4c6cd" />)}<circle cx="30" cy="28" r="4" fill="#e39aa9" /></> },
}

export const bloomColor = (s: Species): string => HEADS[s].bud

/** Roots at the bottom centre. A bud until `open`, then it blooms with a small spring. */
export const Flower = ({ species, open, height = 90, className }: { species: Species; open: boolean; height?: number; className?: string }) => {
  const f = HEADS[species]
  return (
    <svg viewBox="0 0 60 104" height={height} preserveAspectRatio="xMidYMax meet" className={className} aria-hidden style={{ overflow: 'visible' }}>
      <path d="M30 104V30" stroke="#3f6440" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 88c-13-1-18-10-19-18 11 1 18 7 19 18zM30 96c12 0 17-8 18-15-10 0-17 5-18 15z" fill="#4d7748" />
      <motion.g
        initial={false} animate={{ scale: open ? 0 : 1, opacity: open ? 0 : 1 }} transition={{ duration: 0.2 }} style={{ transformBox: 'view-box', transformOrigin: '30px 36px' }}
      >
        <path d="M30 15c7 6 8 12 6 18H24c-2-6-1-12 6-18z" fill={f.bud} />
        <path d="M30 41c-9-1-11-9-8-17 3 2 5 5 8 9 3-4 5-7 8-9 3 8 1 16-8 17z" fill="#7b9c69" />
      </motion.g>
      <motion.g
        initial={false} animate={{ scale: open ? 1 : 0, rotate: open ? 0 : -50 }} transition={{ type: 'spring', stiffness: 170, damping: 13 }}
        style={{ transformBox: 'view-box', transformOrigin: '30px 30px' }}
      >{f.head}</motion.g>
    </svg>
  )
}
