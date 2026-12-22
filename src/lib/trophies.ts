export interface TrophyStats {
  streak: number; activeDays: number; bestHabit: number; habitsDone: number; fullBloomDays: number; water: number
  tasks: number; blocks: number; topThreeDays: number; events: number; claimed: number; journal: number; moods: number; good: number
  books: number; pages: number; noSpend: number; expenses: number; goalsSet: number; goalsDone: number; steps: number
  vision: number; notes: number; resets: number; sleep: number; breathe: number; level: number
}
export interface Trophy { id: string; name: string; how: string; stat: keyof TrophyStats; target: number }
const t = (id: string, name: string, how: string, stat: keyof TrophyStats, target: number): Trophy => ({ id, name, how, stat, target })

export const TROPHIES: Trophy[] = [
  t('first-bloom', 'First bloom', 'Finish a habit once', 'habitsDone', 1),
  t('bloom-50', 'Flower bed', 'Finish habits 50 times', 'habitsDone', 50),
  t('bloom-250', 'Wild meadow', 'Finish habits 250 times', 'habitsDone', 250),
  t('full-1', 'All in flower', 'Finish every habit in one day', 'fullBloomDays', 1),
  t('full-10', 'Midsummer', 'Finish every habit on 10 days', 'fullBloomDays', 10),
  t('streak-3', 'Taking root', 'Keep a 3-day streak', 'streak', 3),
  t('streak-7', 'One good week', 'Keep a 7-day streak', 'streak', 7),
  t('streak-30', 'Full moon', 'Keep a 30-day streak', 'streak', 30),
  t('streak-100', 'Hundred mornings', 'Keep a 100-day streak', 'streak', 100),
  t('days-50', 'Familiar path', 'Be active on 50 days', 'activeDays', 50),
  t('habit-21', 'Second nature', 'Keep one habit for 21 days', 'bestHabit', 21),
  t('habit-66', 'Part of you', 'Keep one habit for 66 days', 'bestHabit', 66),
  t('water-100', 'Clear spring', 'Drink 100 glasses of water', 'water', 100),
  t('task-1', 'Off the list', 'Finish a to-do', 'tasks', 1),
  t('task-50', 'Clear desk', 'Finish 50 to-dos', 'tasks', 50),
  t('block-25', 'In rhythm', 'Tick 25 schedule blocks', 'blocks', 25),
  t('block-200', 'Clockwork garden', 'Tick 200 schedule blocks', 'blocks', 200),
  t('three-1', 'What mattered', 'Finish all top three in a day', 'topThreeDays', 1),
  t('three-20', 'Clear-eyed', 'Finish all top three on 20 days', 'topThreeDays', 20),
  t('event-10', 'Dates in ink', 'Add 10 calendar events', 'events', 10),
  t('claimed-5', 'Hours of my own', 'Plan 5 things into free time', 'claimed', 5),
  t('journal-1', 'Dear diary', 'Write a journal page', 'journal', 1),
  t('journal-30', 'Well-worn notebook', 'Write 30 journal pages', 'journal', 30),
  t('mood-14', 'Weather watcher', 'Note your mood on 14 days', 'moods', 14),
  t('good-30', 'Small good things', 'Write down 30 good things', 'good', 30),
  t('book-1', 'The end', 'Finish a book', 'books', 1),
  t('book-10', 'Bowed shelf', 'Finish 10 books', 'books', 10),
  t('pages-1000', 'A thousand pages', 'Log 1,000 pages', 'pages', 1000),
  t('nospend-1', 'Quiet pockets', 'Log a no-spend day', 'noSpend', 1),
  t('nospend-20', 'Full jar', 'Log 20 no-spend days', 'noSpend', 20),
  t('expense-30', 'Every receipt', 'Log 30 purchases', 'expenses', 30),
  t('goal-1', 'Seed planted', 'Set a goal', 'goalsSet', 1),
  t('goal-done', 'Harvest', 'Achieve a goal', 'goalsDone', 1),
  t('goal-5', 'Good year', 'Achieve 5 goals', 'goalsDone', 5),
  t('steps-10', 'Stepping stones', 'Tick 10 milestones', 'steps', 10),
  t('vision-3', 'Pictures of later', 'Put 3 cards on the vision board', 'vision', 3),
  t('notes-5', 'Pocket of notes', 'Keep 5 notes', 'notes', 5),
  t('reset-1', 'Fresh soil', 'Finish a weekly reset', 'resets', 1),
  t('reset-8', 'Steady gardener', 'Finish 8 weekly resets', 'resets', 8),
  t('sleep-7', 'Seven nights', 'Log 7 nights of sleep', 'sleep', 7),
  t('breathe-30', 'Slow air', 'Breathe for 30 minutes', 'breathe', 30),
  t('level-5', 'Young tree', 'Reach level 5', 'level', 5),
  t('level-10', 'Old oak', 'Reach level 10', 'level', 10),
]
export const earned = (stats: TrophyStats): string[] => TROPHIES.filter(x => stats[x.stat] >= x.target).map(x => x.id)
