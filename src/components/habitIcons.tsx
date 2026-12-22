import {
  Bed, BookOpen, Brush, Dumbbell, Droplet, Footprints, Heart, House, Languages, Leaf, Moon, Music, Pencil, PersonStanding, Phone, PhoneOff, PiggyBank,
  Pill, CookingPot, Sparkles, Sun, Wind, type LucideIcon,
} from 'lucide-react'

export const HABIT_ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles, droplet: Droplet, book: BookOpen, wind: Wind, dumbbell: Dumbbell, moon: Moon, piggy: PiggyBank, leaf: Leaf, person: PersonStanding,
  pencil: Pencil, music: Music, home: House, phone: Phone, pot: CookingPot, phoneoff: PhoneOff, heart: Heart, sun: Sun, steps: Footprints, bed: Bed,
  pill: Pill, brush: Brush, language: Languages,
}
export const HabitIcon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const I = HABIT_ICONS[name] ?? Sparkles
  return <I size={size} aria-hidden />
}
