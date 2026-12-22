import type { ThemeId, Tint } from '../data/types'

type RGB = [number, number, number]
export const hexToRgb = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const rgbToHex = (c: RGB): string => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`
const lum = (c: RGB): number => {
  const [r, g, b] = c.map(v => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as RGB
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string): number => {
  const x = lum(hexToRgb(a))
  const y = lum(hexToRgb(b))
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
export const mix = (a: string, b: string, t: number): string => {
  const x = hexToRgb(a)
  const y = hexToRgb(b)
  return rgbToHex([0, 1, 2].map(i => x[i as 0]! + (y[i as 0]! - x[i as 0]!) * t) as RGB)
}
/** Nudge a colour toward the text colour until it is readable on every given background. */
export const readable = (color: string, text: string, backgrounds: string[], min = 4.6): string => {
  for (let t = 0; t <= 1; t += 0.05) {
    const c = mix(color, text, t)
    if (backgrounds.every(b => contrast(c, b) >= min)) return c
  }
  return text
}
export const inkOn = (bg: string): string => (contrast('#ffffff', bg) >= contrast('#241812', bg) ? '#ffffff' : '#241812')

export interface Theme {
  id: ThemeId
  name: string
  dark: boolean
  bg: string
  card: string
  inset: string
  line: string
  text: string
  muted: string
  accent: string
  tints: Record<Tint, string>
}
const light: Record<Tint, string> = {
  sky: '#b9d3df', terracotta: '#dfa58a', periwinkle: '#bcc0e4', sage: '#bccda9', tan: '#dcc39c',
  slate: '#b7c3ca', peach: '#f0c4a4', mauve: '#d0b5cd', rose: '#e6b4b4',
}
const dark: Record<Tint, string> = {
  sky: '#365363', terracotta: '#74432f', periwinkle: '#454a79', sage: '#44593b', tan: '#65502f',
  slate: '#414f59', peach: '#784e35', mauve: '#5d4260', rose: '#713f49',
}
const list: Theme[] = [
  { id: 'latte', name: 'Oat milk', dark: false, bg: '#f3ebe0', card: '#fcf8ef', inset: '#f1e7d8', line: '#e5d8c5', text: '#3a2a20', muted: '#6e5a4b', accent: '#8a5a3c', tints: light },
  { id: 'damson', name: 'Damson dusk', dark: true, bg: '#2a1c2b', card: '#382739', inset: '#463247', line: '#543d55', text: '#f7eaf0', muted: '#ccb3c6', accent: '#dba0b9', tints: dark },
  { id: 'fern', name: 'Fern morning', dark: false, bg: '#e2eada', card: '#f6f9f0', inset: '#e4ecdb', line: '#cfdbc2', text: '#24331f', muted: '#4f614a', accent: '#4c7345', tints: light },
  { id: 'petal', name: 'Petal letter', dark: false, bg: '#f7e3e2', card: '#fef6f4', inset: '#f8e6e4', line: '#ecd0ce', text: '#42242b', muted: '#775058', accent: '#a64e66', tints: light },
  { id: 'midnight', name: 'Lamplight', dark: true, bg: '#0d1422', card: '#172033', inset: '#212c44', line: '#2f3c58', text: '#eaeef8', muted: '#a9b4cc', accent: '#e3b76c', tints: dark },
]
export const THEMES = Object.fromEntries(list.map(t => [t.id, t])) as Record<ThemeId, Theme>
export const THEME_LIST = list

/** The photo overlay is as thin as it can be while secondary text stays AA on the worst possible pixel. */
export const overlayAlpha = (t: Theme): number => {
  const worst = t.dark ? '#ffffff' : '#000000'
  for (let a = 0.5; a < 1; a += 0.01) if (contrast(t.muted, mix(worst, t.bg, a)) >= 4.5) return Math.round(a * 100) / 100
  return 1
}

export const themeVars = (id: ThemeId, custom: string | null): Record<string, string> => {
  const t = THEMES[id]
  const accent = custom ?? t.accent
  const vars: Record<string, string> = {
    '--bg': t.bg, '--card': t.card, '--inset': t.inset, '--line': t.line, '--text': t.text, '--muted': t.muted,
    '--accent': accent,
    '--on-accent': inkOn(accent),
    '--accent-ink': readable(accent, t.text, [t.bg, t.card, t.inset]),
    '--shadow': t.dark ? '0 10px 30px -14px rgb(0 0 0 / .55)' : '0 10px 28px -16px rgb(90 60 35 / .34)',
  }
  for (const [k, v] of Object.entries(t.tints)) {
    vars[`--t-${k}`] = v
    vars[`--t-${k}-deep`] = t.dark ? mix(v, '#ffffff', 0.12) : mix(v, t.text, 0.12)
  }
  return vars
}
