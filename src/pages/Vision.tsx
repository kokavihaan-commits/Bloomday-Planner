import { DndContext, MouseSensor, TouchSensor, useDraggable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Mountain, Pencil, Plus, Trash2 } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Flower } from '../art/Flower'
import { PhotoButton } from '../components/PhotoButton'
import { Bar, Button, cx, Dialog, Empty, Field, IconButton, PageHead, SelectField, TextField } from '../components/ui'
import { useImage, useTable } from '../data/hooks'
import { deleteImage, deleteVision, saveVision } from '../data/repo'
import type { VisionCard } from '../data/types'
import { toast } from '../state/ui'
import { useGoalViews } from '../widgets/Summaries'

const HEIGHT = 330
const Photo = ({ id }: { id: string | null }) => {
  const url = useImage(id)
  return url ? <img src={url} alt="" draggable={false} className="size-full object-cover" /> : <span className="grid size-full place-items-center bg-[var(--t-sky)] text-ink"><Mountain size={34} aria-hidden /></span>
}
const Pinned = ({ card, left, top, width, progress, onEdit }: { card: VisionCard; left: number; top: number; width: number; progress: number | null; onEdit: () => void }) => {
  const { setNodeRef, listeners, transform, isDragging } = useDraggable({ id: card.id })
  return (
    <li ref={setNodeRef} {...listeners} data-card={card.title} className={cx('absolute cursor-grab select-none rounded-lg border border-line bg-card p-2.5 pb-3 shadow-[var(--shadow)] [-webkit-touch-callout:none]', isDragging && 'z-10 cursor-grabbing shadow-2xl')} style={{ width, left, top, zIndex: isDragging ? 9 : undefined, transform: `translate(${transform?.x ?? 0}px,${transform?.y ?? 0}px) rotate(${isDragging ? 0 : card.tilt}deg)`, transition: isDragging ? undefined : 'rotate .2s' }}>
      <div className="aspect-[4/3] overflow-hidden rounded"><Photo id={card.imageId} /></div>
      <div className="mt-2 flex items-start gap-1"><h2 className="min-w-0 flex-1 text-[22px] [overflow-wrap:anywhere]">{card.title}</h2><IconButton label={`Edit ${card.title}`} className="!size-8" onClick={onEdit}><Pencil size={14} /></IconButton></div>
      {card.nextStep && <p className="mb-1 text-[13px] leading-snug text-muted">Next: {card.nextStep}</p>}
      {progress !== null && <div className="mt-2"><Bar value={progress} label={`${card.title} progress`} /></div>}
    </li>
  )
}
const VisionForm = ({ card, onClose, onNudge }: { card?: VisionCard; onClose: () => void; onNudge: (dx: number, dy: number) => void }) => {
  const goals = useTable('goals')
  const [v, setV] = useState({ title: card?.title ?? '', nextStep: card?.nextStep ?? '', imageId: card?.imageId ?? null, progress: card?.progress ?? null, goalId: card?.goalId ?? '' })
  const patch = (p: Partial<typeof v>): void => setV({ ...v, ...p })
  const save = async (): Promise<void> => {
    await saveVision({ ...(card && { id: card.id }), title: v.title.trim(), nextStep: v.nextStep.trim(), imageId: v.imageId, progress: v.goalId ? null : v.progress, goalId: v.goalId || null })
    if (card?.imageId && card.imageId !== v.imageId) await deleteImage(card.imageId)
    onClose()
  }
  return (
    <Dialog title={card ? 'Edit card' : 'New card'} onClose={onClose}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (v.title.trim()) void save() }}>
        <div className="aspect-[4/3] overflow-hidden rounded-tile"><Photo id={v.imageId} /></div>
        <PhotoButton label={v.imageId ? 'Change photo' : 'Add a photo'} longest={1100} onPhoto={imageId => patch({ imageId })} />
        <TextField label="What do you picture?" value={v.title} maxLength={70} placeholder="A studio with morning light" onChange={e => patch({ title: e.target.value })} />
        <TextField label="Next step" hint="optional" value={v.nextStep} maxLength={90} placeholder="Ask about the shed" onChange={e => patch({ nextStep: e.target.value })} />
        <SelectField label="Progress" value={v.goalId || (v.progress === null ? '' : 'own')} onChange={x => patch(x === 'own' ? { goalId: '', progress: v.progress ?? 0 } : x === '' ? { goalId: '', progress: null } : { goalId: x })} options={[{ value: '', label: 'No progress bar' }, { value: 'own', label: 'I will set it myself' }, ...goals.map(g => ({ value: g.id, label: `From goal: ${g.title}` }))]} />
        {!v.goalId && v.progress !== null && <Field label={`${Math.round(v.progress * 100)}% there`}>{id => <input id={id} type="range" min={0} max={100} step={5} value={v.progress! * 100} onChange={e => patch({ progress: Number(e.target.value) / 100 })} className="w-full accent-[var(--accent)]" />}</Field>}
        {card && <div role="group" aria-label="Move the card" className="flex items-center gap-1 text-sm"><span className="mr-2">Move it</span>{([['left', -1, 0, ArrowLeft], ['right', 1, 0, ArrowRight], ['up', 0, -1, ArrowUp], ['down', 0, 1, ArrowDown]] as const).map(([n, x, y, I]) => <IconButton key={n} label={`Move ${n}`} className="border border-line" onClick={() => onNudge(x * 40, y * 40)}><I size={16} /></IconButton>)}</div>}
        <div className="flex gap-2">{card && <Button onClick={async () => { const undo = await deleteVision(card.id); onClose(); toast('Card deleted', undo) }}><Trash2 size={16} />Delete</Button>}<Button type="submit" tone="solid" className="ml-auto" disabled={!v.title.trim()}>{card ? 'Save card' : 'Pin it up'}</Button></div>
      </form>
    </Dialog>
  )
}
export const VisionPage = () => {
  const cards = [...useTable('visionCards')].sort((a, b) => a.z - b.z)
  const goals = useGoalViews()
  const board = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(1100)
  const [form, setForm] = useState<{ id?: string } | null>(null)
  useLayoutEffect(() => {
    const o = new ResizeObserver(() => { if (board.current) setW(board.current.clientWidth) })
    o.observe(board.current!)
    return () => o.disconnect()
  }, [])
  const phone = W < 640
  const width = phone ? Math.min(168, (W - 12) / 2) : 230
  const free = Math.max(1, W - width)
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 5 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }))
  // Phones keep their own arrangement, two across until you move something.
  const order = [...cards].sort((a, b) => a.id.localeCompare(b.id))
  const place = (c: VisionCard): { x: number; y: number } => {
    if (!phone) return { x: c.x * free, y: c.y }
    const i = order.findIndex(o => o.id === c.id)
    return { x: (c.phone?.x ?? i % 2) * free, y: c.phone?.y ?? Math.floor(i / 2) * 285 + (i % 2) * 26 }
  }
  const shift = (id: string, dx: number, dy: number): void => {
    const c = cards.find(x => x.id === id)
    if (!c) return
    const p = place(c)
    const to = { x: Math.max(0, Math.min(1, (p.x + dx) / free)), y: Math.max(0, p.y + dy) }
    void saveVision({ id, title: c.title, z: Date.now(), ...(phone ? { phone: to } : to) })
  }
  const height = Math.max(phone ? 480 : 600, ...cards.map(c => place(c).y + HEIGHT))
  return (
    <>
      <PageHead title="Vision board" sub={cards.length ? 'Drag the cards wherever they feel right.' : undefined}><Button tone="solid" onClick={() => setForm({})}><Plus size={17} />New card</Button></PageHead>
      <DndContext sensors={sensors} onDragEnd={(e: DragEndEvent) => shift(String(e.active.id), e.delta.x, e.delta.y)}>
        <div ref={board} className="relative" style={{ height: cards.length ? height : undefined }}>
          {cards.length ? <ul>{cards.map(c => { const p = place(c); return <Pinned key={c.id} card={c} left={p.x} top={p.y} width={width} progress={c.goalId ? (goals.find(g => g.goal.id === c.goalId)?.ratio ?? null) : c.progress} onEdit={() => setForm({ id: c.id })} /> })}</ul>
            : <div className="card"><Empty art={<Flower species="tulip" open height={96} />} title="Pin up a picture of later">A photo, a few words and one next step. Pictures stay on this device.</Empty></div>}
        </div>
      </DndContext>
      {form && <VisionForm key={form.id ?? 'new'} card={cards.find(c => c.id === form.id)} onClose={() => setForm(null)} onNudge={(x, y) => form.id && shift(form.id, x, y)} />}
    </>
  )
}
