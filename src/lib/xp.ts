export const XP = {
  habit: 10, task: 5, block: 5, journal: 10, mood: 3, sleep: 3, breathe: 5, pages: 5, book: 25,
  step: 10, goal: 50, nospend: 5, reset: 20,
} as const
export type XpKind = keyof typeof XP

export const LEVEL_NAMES = [
  'Seed', 'Sprout', 'Seedling', 'Sapling', 'Young tree', 'Leafy tree', 'Budding tree', 'Blossoming tree',
  'Fruiting tree', 'Old oak', 'Quiet grove', 'Wild wood',
] as const

/** Total XP needed to reach a level: 0, 100, 250, 450, 700 … */
export const xpForLevel = (level: number): number => 25 * (level - 1) * (level + 2)

export interface Level { level: number; name: string; into: number; size: number; ratio: number }
export const levelFor = (xp: number): Level => {
  let level = 1
  while (xp >= xpForLevel(level + 1)) level++
  const from = xpForLevel(level)
  const size = xpForLevel(level + 1) - from
  return { level, name: LEVEL_NAMES[Math.min(level, LEVEL_NAMES.length) - 1]!, into: xp - from, size, ratio: (xp - from) / size }
}
