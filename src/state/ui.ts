import { create } from 'zustand'
import type { DayItem } from '../lib/schedule'
import type { CalEvent, ISODate } from '../data/types'

export const PAGES = ['home', 'calendar', 'goals', 'journal', 'library', 'money', 'vision', 'notes', 'reset', 'trophies', 'settings'] as const
export type Page = (typeof PAGES)[number]
export interface Toast { id: number; text: string; undo?: () => unknown }

interface UI {
  page: Page
  wide: boolean
  capture: boolean
  toasts: Toast[]
  item: { item: DayItem; date: ISODate } | null
  event: { event: Partial<CalEvent>; date: ISODate } | null
  set: (p: Partial<UI>) => void
  toast: (text: string, undo?: () => unknown) => void
  dropToast: (id: number) => void
}
const fromHash = (): Page => {
  const h = location.hash.replace(/^#\/?/, '')
  return (PAGES as readonly string[]).includes(h) ? (h as Page) : 'home'
}
let n = 0
export const useUI = create<UI>((set, get) => ({
  page: fromHash(), wide: false, capture: false, toasts: [], item: null, event: null,
  set: p => set(p),
  toast: (text, undo) => {
    const id = ++n
    set({ toasts: [...get().toasts.slice(-2), { id, text, undo }] })
    window.setTimeout(() => get().dropToast(id), undo ? 7000 : 3500)
  },
  dropToast: id => set({ toasts: get().toasts.filter(t => t.id !== id) }),
}))
export const go = (p: Page): void => { location.hash = `/${p}` }
window.addEventListener('hashchange', () => {
  useUI.setState({ page: fromHash() })
  window.scrollTo(0, 0)
})
export const toast = (text: string, undo?: () => unknown): void => useUI.getState().toast(text, undo)
