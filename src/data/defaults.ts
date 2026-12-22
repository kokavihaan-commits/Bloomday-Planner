import type { Habit, Profile, Settings, Species, Tint, WidgetId } from './types'
import { currencyFor } from '../lib/money'

export const WIDGETS: { id: WidgetId; label: string }[] = [
  { id: 'topThree', label: 'Top three' }, { id: 'timeline', label: 'Day timeline' }, { id: 'water', label: 'Drink water' },
  { id: 'mood', label: 'Mood' }, { id: 'library', label: 'Library shelf' }, { id: 'sleep', label: 'Sleep' },
  { id: 'orchard', label: 'Orchard' }, { id: 'breathe', label: 'Breathe' }, { id: 'balance', label: 'Life balance' },
  { id: 'consistency', label: 'Consistency' }, { id: 'money', label: 'Money left' }, { id: 'goals', label: 'Goals' },
]
export const TINTS: Tint[] = ['sky', 'terracotta', 'periwinkle', 'sage', 'tan', 'slate', 'peach', 'mauve', 'rose']
export const SPECIES: Species[] = [
  'poppy', 'daisy', 'tulip', 'bluebell', 'sunflower', 'lavender', 'cosmos', 'cornflower', 'marigold', 'lily', 'forgetmenot', 'peony',
]
export const newProfile = (): Profile => ({ id: 'me', name: '', age: null, step: 0, onboarded: false })
export const newSettings = (): Settings => {
  const locale = typeof navigator === 'undefined' ? 'en-US' : navigator.language
  const h12 = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12
  return {
    id: 'app', theme: 'latte', accent: null, photoId: null, currency: currencyFor(locale), weekStart: 1,
    timeFormat: h12 ? '12' : '24', monthlyBudget: null, yearlyBooks: 12,
    widgets: Object.fromEntries(WIDGETS.map(w => [w.id, true])) as Settings['widgets'],
  }
}

export type HabitInput = Omit<Habit, 'id' | 'order' | 'createdOn' | 'archived'>
export interface Preset extends HabitInput { widget?: WidgetId }
const p = (
  title: string, icon: string, tint: Tint, species: Species, type: Habit['type'], target: number, unit: string,
  area: Habit['area'], link: Habit['link'] = null, widget?: WidgetId,
): Preset => ({ title, icon, tint, species, type, target, unit, area, link, widget })

export const PRESETS: Preset[] = [
  p('Drink water', 'droplet', 'sky', 'forgetmenot', 'count', 8, 'glasses', 'body', 'water', 'water'),
  p('Read', 'book', 'tan', 'sunflower', 'count', 20, 'pages', 'mind', 'reading', 'library'),
  p('Meditate', 'wind', 'periwinkle', 'lavender', 'duration', 10, 'min', 'mind', 'meditation', 'breathe'),
  p('Move my body', 'dumbbell', 'terracotta', 'poppy', 'duration', 30, 'min', 'body'),
  p('Sleep on time', 'moon', 'slate', 'bluebell', 'yesno', 1, '', 'body', 'sleep', 'sleep'),
  p('No-spend day', 'piggy', 'sage', 'daisy', 'yesno', 1, '', 'life', 'nospend', 'money'),
  p('Go outside', 'leaf', 'sage', 'marigold', 'yesno', 1, '', 'body'),
  p('Stretch', 'person', 'peach', 'cosmos', 'duration', 10, 'min', 'body'),
  p('Study', 'pencil', 'mauve', 'cornflower', 'duration', 45, 'min', 'mind'),
  p('Practise music', 'music', 'rose', 'tulip', 'duration', 20, 'min', 'mind'),
  p('Tidy one thing', 'home', 'tan', 'lily', 'yesno', 1, '', 'life'),
  p('Call someone I love', 'phone', 'rose', 'peony', 'weekly', 2, 'times', 'life'),
  p('Cook at home', 'pot', 'peach', 'marigold', 'weekly', 4, 'times', 'life'),
  p('Screens off by ten', 'phoneoff', 'slate', 'bluebell', 'yesno', 1, '', 'life'),
]
