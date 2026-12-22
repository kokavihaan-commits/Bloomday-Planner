export type ISODate = string // YYYY-MM-DD, always the local calendar date
export type Time = string // HH:mm, 24-hour
/** 0 = Sunday … 6 = Saturday, same as Date#getDay */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface Profile { id: 'me'; name: string; age: number | null; step: number; onboarded: boolean }

export type ThemeId = 'latte' | 'damson' | 'fern' | 'petal' | 'midnight'
export type WidgetId =
  | 'water' | 'mood' | 'topThree' | 'timeline' | 'library' | 'sleep' | 'orchard'
  | 'breathe' | 'balance' | 'consistency' | 'money' | 'goals'

export interface Settings {
  id: 'app'
  theme: ThemeId
  accent: string | null
  photoId: string | null
  currency: string
  weekStart: 0 | 1
  timeFormat: '12' | '24'
  monthlyBudget: number | null
  yearlyBooks: number
  widgets: Record<WidgetId, boolean>
}

export interface ScheduleBlock {
  id: string
  weekday: Weekday
  title: string
  start: Time | null
  end: Time | null
  order: number
  activeFrom: ISODate
  activeTo: ISODate | null
}
export interface BlockOverrides { title?: string; start?: Time | null; end?: Time | null }
export interface ScheduleLog {
  id: string // blockId|date
  blockId: string
  date: ISODate
  status: 'open' | 'done' | 'skipped'
  overrides: BlockOverrides
}

export interface Task {
  id: string
  title: string
  due: ISODate | null
  start: Time | null
  end: Time | null
  minutes: number
  done: boolean
  doneOn: ISODate | null
  claimed: boolean // placed by hand in Plan mode
  createdAt: number
}
export interface TopThree { date: ISODate; keys: string[] }

export type HabitType = 'yesno' | 'count' | 'duration' | 'weekly'
export type Area = 'body' | 'mind' | 'life'
export type HabitLink = 'water' | 'reading' | 'meditation' | 'nospend' | 'sleep' | null
export type Tint = 'sky' | 'terracotta' | 'periwinkle' | 'sage' | 'tan' | 'slate' | 'peach' | 'mauve' | 'rose'
export type Species =
  | 'poppy' | 'daisy' | 'tulip' | 'bluebell' | 'sunflower' | 'lavender'
  | 'cosmos' | 'cornflower' | 'marigold' | 'lily' | 'forgetmenot' | 'peony'

export interface Habit {
  id: string
  title: string
  icon: string
  tint: Tint
  species: Species
  type: HabitType
  target: number
  unit: string
  area: Area
  link: HabitLink
  order: number
  createdOn: ISODate
  archived: boolean
}
export interface HabitLog { id: string; habitId: string; date: ISODate; value: number; done: boolean }

export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly'
export interface CalEvent {
  id: string
  title: string
  date: ISODate
  start: Time | null // null = all day
  end: Time | null
  color: Tint
  repeat: Repeat
  until: ISODate | null
  except: ISODate[]
}

export interface Milestone { id: string; title: string; done: boolean }
export interface Goal {
  id: string
  title: string
  category: string
  month: string | null // YYYY-MM
  why: string
  kind: 'number' | 'steps'
  target: number
  current: number
  unit: string
  steps: Milestone[]
  habitId: string | null
  achievedOn: ISODate | null
  createdOn: ISODate
  order: number
}
export interface BoardCard { id: string; text: string; tint: Tint; order: number }

export type Mood = 1 | 2 | 3 | 4 | 5
export interface JournalDay { date: ISODate; mood: Mood | null; diary: string; good: [string, string, string] }
export interface SleepNight { date: ISODate; minutes: number }
export interface BreatheSession { id: string; date: ISODate; minutes: number }

export interface Book {
  id: string
  title: string
  author: string
  pages: number
  page: number
  seed: number
  finishedOn: ISODate | null
  createdAt: number
}
export interface ReadingLog { id: string; bookId: string; date: ISODate; pages: number }

export interface Expense {
  id: string
  date: ISODate
  title: string
  amount: number
  currency: string
  category: string
  noSpend: boolean
  createdAt: number
}
export interface QuickBuy { id: string; title: string; amount: number; category: string }

export interface VisionCard {
  id: string
  title: string
  nextStep: string
  imageId: string | null
  progress: number | null
  goalId: string | null
  x: number // 0..1 of the free width
  y: number // px
  phone?: { x: number; y: number } // its own arrangement on small screens
  tilt: number
  z: number
}
export interface ImageRow { id: string; blob: Blob }
export interface Note {
  id: string
  title: string
  body: string
  tint: Tint | null
  pinned: boolean
  updatedAt: number
}
export interface WeeklyReset {
  week: ISODate
  well: string
  wait: string
  next: string
  priorities: string[]
  taskIds: string[]
  finished: boolean
}
export interface XpEvent { id: string; date: ISODate; amount: number; kind: string }
export interface TrophyRow { id: string; date: ISODate }
export interface KV { key: string; value: unknown }
export interface RunningTimer { habitId: string; date: ISODate; startedAt: number; base: number; cap: number }
