import { create } from 'zustand'
import { nowMinutes, phaseAt, toISO, type Phase } from '../lib/dates'
import type { ISODate } from '../data/types'

interface Clock { today: ISODate; minute: number; phase: Phase }
const read = (): Clock => {
  const d = new Date()
  return { today: toISO(d), minute: nowMinutes(d), phase: phaseAt(d) }
}
export const useClock = create<Clock>(read)

/** Ticks on each new minute, so local midnight is caught, and again whenever the window comes back. */
export const startClock = (): (() => void) => {
  let timer = 0
  const tick = (): void => {
    window.clearTimeout(timer)
    const next = read()
    const old = useClock.getState()
    if (next.today !== old.today || next.minute !== old.minute || next.phase !== old.phase) useClock.setState(next)
    timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
  }
  tick()
  const events = ['focus', 'pageshow'] as const
  events.forEach(e => window.addEventListener(e, tick))
  document.addEventListener('visibilitychange', tick)
  return () => {
    window.clearTimeout(timer)
    events.forEach(e => window.removeEventListener(e, tick))
    document.removeEventListener('visibilitychange', tick)
  }
}
