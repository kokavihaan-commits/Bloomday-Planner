import { Check } from 'lucide-react'
import { useSettings } from '../data/hooks'
import { saveSettings } from '../data/repo'
import { THEME_LIST } from '../lib/themes'
import { cx } from './ui'

export const ThemePicker = () => {
  const { theme } = useSettings()
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {THEME_LIST.map(t => (
        <button
          key={t.id} type="button" aria-pressed={t.id === theme} onClick={() => void saveSettings({ theme: t.id })}
          className={cx('overflow-hidden rounded-tile border-2 text-left transition', t.id === theme ? 'border-accent-ink' : 'border-line')} style={{ background: t.bg, color: t.text }}
        >
          <svg viewBox="0 0 120 74" className="block w-full" aria-hidden>
            <circle cx="88" cy="22" r="9" fill={t.accent} />
            <path d="M0 50c30-18 52-14 74-4s34 4 46-2v30H0z" fill={t.tints.sage} /><path d="M0 62c36-12 74 4 120-4v16H0z" fill={t.tints.sky} />
            <rect x="12" y="14" width="46" height="26" rx="7" fill={t.card} stroke={t.line} /><rect x="18" y="21" width="26" height="3.4" rx="1.7" fill={t.text} /><rect x="18" y="29" width="17" height="3" rx="1.5" fill={t.muted} />
          </svg>
          <span className="flex min-h-10 items-center justify-between px-3 text-sm font-medium">{t.name}{t.id === theme && <Check size={16} />}</span>
        </button>
      ))}
    </div>
  )
}
