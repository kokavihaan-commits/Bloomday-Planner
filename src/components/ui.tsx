import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import {
  useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes,
} from 'react'
import { useUI } from '../state/ui'

export const cx = (...c: (string | false | null | undefined)[]): string => c.filter(Boolean).join(' ')

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'solid' | 'soft' | 'ghost' | 'danger'; small?: boolean }
export const Button = ({ tone = 'soft', small, className, ...p }: BtnProps) => (
  <button
    type="button"
    {...p}
    className={cx(
      'inline-flex items-center justify-center gap-2 rounded-full font-medium transition active:scale-[.97] enabled:hover:brightness-[1.04]',
      small ? 'min-h-9 px-3.5 text-sm' : 'min-h-11 px-5',
      tone === 'solid' && 'bg-accent text-on-accent',
      tone === 'soft' && 'border border-line bg-inset text-ink',
      tone === 'ghost' && 'text-accent-ink hover:bg-inset',
      tone === 'danger' && 'bg-[#a3352b] text-white',
      className,
    )}
  />
)
export const IconButton = ({ label, className, solid, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; solid?: boolean }) => (
  <button
    type="button" aria-label={label} title={label} {...p}
    className={cx(
      'grid size-10 shrink-0 place-items-center rounded-full transition active:scale-95',
      solid ? 'bg-accent text-on-accent' : 'text-muted enabled:hover:bg-inset enabled:hover:text-ink', className,
    )}
  />
)

export const Card = ({ title, action, children, className, id }: {
  title?: string; action?: ReactNode; children: ReactNode; className?: string; id?: string
}) => (
  <section id={id} aria-label={title} className={cx('card relative min-w-0 p-5', className)}>
    {title && (
      <header className="mb-3 flex min-h-10 items-center justify-between gap-2">
        <h2 className="text-[26px]">{title}</h2>
        {action}
      </header>
    )}
    {children}
  </section>
)

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) => {
  const id = useId()
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}{hint && <span className="font-normal text-muted"> ({hint})</span>}</label>
      {children(id)}
    </div>
  )
}
export const TextField = ({ label, hint, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) => (
  <Field label={label} hint={hint}>{id => <input id={id} autoComplete="off" {...p} className={cx('field', p.className)} />}</Field>
)
export const AreaField = ({ label, hint, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) => (
  <Field label={label} hint={hint}>{id => <textarea id={id} rows={3} {...p} className={cx('field', p.className)} />}</Field>
)
export const SelectField = <V extends string>({ label, value, onChange, options }: {
  label: string; value: V; onChange: (v: V) => void; options: { value: V; label: string }[]
}) => (
  <Field label={label}>
    {id => (
      <select id={id} className="field" value={value} onChange={e => onChange(e.target.value as V)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    )}
  </Field>
)

export const Tabs = <V extends string>({ label, value, onChange, options, tight }: {
  label: string; value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; tight?: boolean
}) => (
  <div role="group" aria-label={label} className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-line bg-inset p-1 [scrollbar-width:none]">
    {options.map(o => (
      <button
        key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
        className={cx('min-h-9 shrink-0 rounded-full font-medium transition', tight ? 'px-[7px] text-[13px]' : 'px-4 text-sm', o.value === value ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink')}
      >{o.label}</button>
    ))}
  </div>
)
export const Switch = ({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
    <span>{label}</span>
    <span className={cx('flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition', on ? 'justify-end border-transparent bg-accent' : 'justify-start border-muted bg-inset')}>
      <motion.span layout className={cx('size-5 rounded-full', on ? 'bg-on-accent' : 'bg-muted')} />
    </span>
  </button>
)

export const Dialog = ({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) => {
  const ref = useRef<HTMLDialogElement>(null)
  const down = useRef(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  return (
    <dialog
      ref={ref} aria-label={title}
      onCancel={e => { e.preventDefault(); onClose() }}
      onPointerDown={e => { down.current = e.target === ref.current }}
      onClick={e => { if (down.current && e.target === ref.current) onClose() }}
      className={cx('m-auto max-h-[90dvh] w-[calc(100%-24px)] overflow-y-auto rounded-card border border-line bg-card p-0 text-ink shadow-2xl', wide ? 'max-w-3xl' : 'max-w-md')}
    >
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="p-5">
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-3xl">{title}</h2>
          <IconButton label="Close" onClick={onClose}><X size={20} /></IconButton>
        </header>
        {children}
      </motion.div>
    </dialog>
  )
}
export const Confirm = ({ title, body, action, onYes, onClose }: { title: string; body: string; action: string; onYes: () => unknown; onClose: () => void }) => (
  <Dialog title={title} onClose={onClose}>
    <p className="mb-5 text-muted">{body}</p>
    <div className="flex justify-end gap-2">
      <Button onClick={onClose}>Cancel</Button>
      <Button tone="danger" onClick={() => { void onYes(); onClose() }}>{action}</Button>
    </div>
  </Dialog>
)

export const Ring = ({ value, size = 48, stroke = 5, color = 'var(--accent)', track = 'var(--line)', children }: {
  value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode
}) => {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c}
          initial={false} animate={{ strokeDashoffset: c * (1 - Math.min(1, value)), opacity: value > 0 ? 1 : 0 }} transition={{ duration: 0.4 }}
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  )
}
export const Bar = ({ value, label, color = 'var(--accent)' }: { value: number; label: string; color?: string }) => (
  <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-inset">
    <motion.div className="h-full rounded-full" style={{ background: color }} initial={false} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={{ duration: 0.4 }} />
  </div>
)
export const Tick = ({ on, label, onToggle, size = 26 }: { on: boolean; label: string; onToggle: () => unknown; size?: number }) => (
  <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={() => void onToggle()} className="grid size-10 shrink-0 place-items-center rounded-full">
    <span className={cx('grid place-items-center rounded-full border-2 transition', on ? 'border-accent bg-accent text-on-accent' : 'border-muted')} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * 0.62} fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ duration: 0.22 }} />
      </svg>
    </span>
  </button>
)
export const Empty = ({ art, title, children }: { art?: ReactNode; title: string; children?: ReactNode }) => (
  <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
    {art}
    <p className="font-serif text-2xl leading-tight">{title}</p>
    <div className="max-w-sm text-muted">{children}</div>
  </div>
)
export const PageHead = ({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) => (
  <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-[44px] sm:text-[54px]">{title}</h1>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </header>
)
export const TintPicker = <V extends string>({ label, value, onChange, options }: { label: string; value: V | null; onChange: (v: V) => void; options: readonly V[] }) => (
  <fieldset>
    <legend className="mb-1.5 text-sm font-medium">{label}</legend>
    <div className="flex flex-wrap gap-1.5">
      {options.map(t => (
        <button
          key={t} type="button" aria-label={t} aria-pressed={t === value} title={t} onClick={() => onChange(t)}
          className={cx('size-9 rounded-full border-2', t === value ? 'border-ink' : 'border-transparent')} style={{ background: `var(--t-${t})` }}
        />
      ))}
    </div>
  </fieldset>
)

/** Text that saves itself: shortly after typing stops, and always before it leaves the screen. */
export const useAutosave = <V,>(saved: V, save: (v: V) => unknown, ms = 400): [V, (v: V) => void] => {
  const [value, setValue] = useState(saved)
  const pending = useRef<{ v: V } | null>(null)
  const timer = useRef(0)
  const saver = useRef(save)
  saver.current = save
  const flush = useRef(() => {
    window.clearTimeout(timer.current)
    const p = pending.current
    pending.current = null
    if (p) void saver.current(p.v)
  })
  useEffect(() => { if (!pending.current) setValue(saved) }, [saved])
  useEffect(() => {
    const f = flush.current
    const hide = (): void => f()
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', hide)
      f()
    }
  }, [])
  return [value, v => {
    setValue(v)
    pending.current = { v }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush.current, ms)
  }]
}

export const Toasts = () => {
  const { toasts, dropToast } = useUI()
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-24 z-50 flex flex-col items-center gap-2 md:bottom-6">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div
            key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.2 }}
            className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-full bg-ink py-1 pl-5 pr-2 text-bg shadow-xl"
          >
            <span className="pr-3">{t.text}</span>
            {t.undo && <button type="button" className="min-h-10 rounded-full px-3 font-semibold underline" onClick={() => { void t.undo!(); dropToast(t.id) }}>Undo</button>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
