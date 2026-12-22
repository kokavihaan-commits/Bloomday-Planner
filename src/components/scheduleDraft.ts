import { useState } from 'react'
import { useTable } from '../data/hooks'
import type { ScheduleBlock, Weekday } from '../data/types'
import { MON_FIRST } from '../lib/dates'
import { uid } from '../lib/id'
import { finishDay, parseSchedule, serialiseDay, serialiseWeek, type ParsedBlock } from '../lib/parseSchedule'
import type { Draft } from '../lib/schedule'

const byTime = (a: ParsedBlock, b: ParsedBlock): number =>
  a.start === null || b.start === null ? Number(a.start === null) - Number(b.start === null) : a.start.localeCompare(b.start)
const fromTemplate = (rows: ScheduleBlock[]): ParsedBlock[] =>
  refresh(rows.filter(b => b.activeTo === null).sort((a, b) => a.order - b.order)
    .map(b => ({ key: b.id, weekday: b.weekday, title: b.title, start: b.start, end: b.end, guessed: false, overlap: false, check: null })))
const refresh = (blocks: ParsedBlock[]): ParsedBlock[] => [
  ...blocks.filter(b => b.weekday === null),
  ...MON_FIRST.flatMap(d => finishDay(blocks.filter(b => b.weekday === d)).sort(byTime)),
]
const loose = (blocks: ParsedBlock[]): string => serialiseDay(blocks.filter(b => b.weekday === null))
const weekText = (blocks: ParsedBlock[]): string => [loose(blocks), serialiseWeek(blocks)].filter(Boolean).join('\n\n')

interface State { blocks: ParsedBlock[]; week: string; typed: { day: Weekday; text: string } | null; needsDays: boolean; dirty: boolean }
export interface ScheduleDraft extends State {
  onDay: (d: Weekday) => ParsedBlock[]
  dayText: (d: Weekday) => string
  typeWeek: (text: string) => void
  typeDay: (d: Weekday, text: string) => void
  chooseDays: (days: Weekday[]) => void
  change: (key: string, p: Partial<ParsedBlock>) => void
  add: (b: Omit<ParsedBlock, 'key'>) => void
  remove: (key: string) => void
  copyDay: (from: Weekday, to: Weekday[]) => void
  /** Items with no day yet. They must be placed or removed before saving, so nothing vanishes. */
  homeless: ParsedBlock[]
  toSave: () => Draft[]
  saved: () => void
}

/** One set of blocks behind the week box, the day tabs and the preview. Whichever you edit, the other two follow. */
export const useScheduleDraft = (): ScheduleDraft => {
  const template = useTable('scheduleBlocks')
  const [s, set] = useState<State>(() => {
    const blocks = fromTemplate(template)
    return { blocks, week: weekText(blocks), typed: null, needsDays: false, dirty: false }
  })
  const setBlocks = (list: ParsedBlock[]): void => {
    const blocks = refresh(list)
    set({ blocks, week: weekText(blocks), typed: null, needsDays: s.needsDays && blocks.some(b => b.weekday === null), dirty: true })
  }
  const onDay = (d: Weekday): ParsedBlock[] => s.blocks.filter(b => b.weekday === d)
  return {
    ...s,
    onDay,
    dayText: d => (s.typed?.day === d ? s.typed.text : serialiseDay(onDay(d))),
    typeWeek: week => {
      const r = parseSchedule(week)
      set({ blocks: refresh(r.blocks), week, typed: null, needsDays: r.needsDays, dirty: true })
    },
    typeDay: (day, text) => {
      const r = parseSchedule(text, { days: [day], single: true })
      const blocks = refresh([...s.blocks.filter(b => b.weekday !== day), ...r.blocks])
      set({ blocks, week: weekText(blocks), typed: { day, text }, needsDays: s.needsDays, dirty: true })
    },
    chooseDays: days => setBlocks(parseSchedule(s.week, { days }).blocks),
    change: (key, p) => setBlocks(s.blocks.map(b => (b.key === key ? { ...b, guessed: false, check: null, ...p } : b))),
    add: b => setBlocks([...s.blocks, { ...b, key: uid() }]),
    remove: key => setBlocks(s.blocks.filter(b => b.key !== key)),
    copyDay: (from, to) => setBlocks([
      ...s.blocks.filter(b => b.weekday === null || !to.includes(b.weekday)),
      ...to.flatMap(weekday => onDay(from).map(b => ({ ...b, weekday, key: uid() }))),
    ]),
    homeless: s.blocks.filter(b => b.weekday === null),
    toSave: () => s.blocks.filter(b => b.weekday !== null).map(b => ({ weekday: b.weekday!, title: b.title, start: b.start, end: b.end, fromId: b.key })),
    saved: () => set({ ...s, dirty: false }),
  }
}
