import { Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Candle, Cat, Cover, Plank, Plant, Spine } from '../art/Books'
import { Bar, Button, Confirm, Dialog, IconButton, PageHead, Switch, TextField } from '../components/ui'
import { useSettings, useTable } from '../data/hooks'
import { addBook, deleteBook, finishBook, saveSettings, setPage, updateBook } from '../data/repo'
import type { Book } from '../data/types'
import { pretty } from '../lib/dates'
import { useClock } from '../state/clock'
import { toast } from '../state/ui'

const BookForm = ({ book, onClose }: { book?: Book; onClose: () => void }) => {
  const [b, setB] = useState({ title: book?.title ?? '', author: book?.author ?? '', pages: book ? String(book.pages) : '' })
  const [finished, setFinished] = useState(false)
  const [sure, setSure] = useState(false)
  const pages = Number(b.pages)
  const ok = b.title.trim() !== '' && Number.isInteger(pages) && pages > 0 && pages < 20000
  const save = async (): Promise<void> => {
    const row = { title: b.title.trim(), author: b.author.trim(), pages }
    if (book) await updateBook(book.id, { ...row, page: book.finishedOn ? pages : Math.min(book.page, pages) })
    else await addBook({ ...row, finished })
    onClose()
  }
  if (sure && book) return <Confirm title={`Delete ${book.title}?`} body="The pages you logged for it go too. Your reading habit keeps its history." action="Delete book" onYes={() => deleteBook(book.id).then(onClose)} onClose={() => setSure(false)} />
  return (
    <Dialog title={book ? 'Edit book' : 'New book'} onClose={onClose}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); if (ok) void save() }}>
        <TextField label="Title" autoFocus value={b.title} maxLength={120} onChange={e => setB({ ...b, title: e.target.value })} />
        <TextField label="Author" hint="optional" value={b.author} maxLength={80} onChange={e => setB({ ...b, author: e.target.value })} />
        <TextField label="Pages" type="number" inputMode="numeric" min={1} value={b.pages} onChange={e => setB({ ...b, pages: e.target.value })} />
        {!book && <Switch label="I have already read it" on={finished} onChange={setFinished} />}
        {book?.finishedOn && <p className="text-muted">Finished {pretty(book.finishedOn, 'd MMMM yyyy')}</p>}
        <div className="flex flex-wrap gap-2">
          {book && <Button onClick={() => setSure(true)}><Trash2 size={16} />Delete</Button>}
          {book?.finishedOn && <Button onClick={() => void finishBook(book.id, false).then(onClose)}>Read it again</Button>}
          <Button type="submit" tone="solid" className="ml-auto" disabled={!ok}>{book ? 'Save book' : 'Add book'}</Button>
        </div>
      </form>
    </Dialog>
  )
}
const Reading = ({ book, onEdit }: { book: Book; onEdit: () => void }) => {
  const [page, setP] = useState('')
  return (
    <li className="card flex gap-4 p-4">
      <Cover book={book} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-1"><div className="min-w-0"><h3 className="text-[25px] [overflow-wrap:anywhere]">{book.title}</h3>{book.author && <p className="text-sm text-muted">{book.author}</p>}</div><IconButton label={`Edit ${book.title}`} onClick={onEdit}><Pencil size={15} /></IconButton></div>
        <p className="mb-1.5 mt-auto pt-2 text-sm">Page {book.page} of {book.pages}</p>
        <Bar value={book.page / book.pages} label={`${book.title} progress`} color="#c0392b" />
        <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={e => { e.preventDefault(); if (page) { const was = book.page; void setPage(book.id, Number(page)); setP(''); toast(`Now on page ${Math.min(book.pages, Number(page))}`, () => setPage(book.id, was)) } }}>
          <input aria-label={`Page you are on in ${book.title}`} type="number" inputMode="numeric" min={0} max={book.pages} placeholder="Page" value={page} onChange={e => setP(e.target.value)} className="field !w-24" />
          <Button small type="submit" disabled={!page}>Log</Button>
          <Button small tone="solid" onClick={() => { void finishBook(book.id, true); toast(`${book.title} joins the shelf`) }}>Finished</Button>
        </form>
      </div>
    </li>
  )
}
const ROW = 184
export const LibraryPage = () => {
  const books = useTable('books')
  const { yearlyBooks } = useSettings()
  const { today } = useClock()
  const [form, setForm] = useState<{ book?: Book } | null>(null)
  const reading = books.filter(b => !b.finishedOn).sort((a, b) => b.createdAt - a.createdAt)
  const done = books.filter(b => b.finishedOn).sort((a, b) => a.finishedOn!.localeCompare(b.finishedOn!) || a.createdAt - b.createdAt)
  const year = today.slice(0, 4)
  const count = done.filter(b => b.finishedOn!.startsWith(year)).length
  return (
    <>
      <PageHead title="Library" sub={`${done.length} finished, ${reading.length} open`}><Button tone="solid" onClick={() => setForm({})}><Plus size={17} />Add a book</Button></PageHead>
      <section aria-label="Bookcase" className="overflow-hidden rounded-card border-[10px] border-[#8a5a3c] bg-[var(--t-tan)] shadow-[var(--shadow)]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pt-6 sm:px-8">
          <div className="mb-6 rounded-md border-[7px] border-[#6f452c] bg-[#fbf3e2] px-5 py-3 text-center text-[#3a2a20] shadow-md">
            <p className="font-serif text-4xl leading-none">{count} of {yearlyBooks}</p><p className="text-sm">books in {year}</p>
            <span className="mt-1 flex justify-center"><IconButton label="Lower the yearly target" className="!size-8 !text-[#3a2a20] hover:!bg-black/10" disabled={yearlyBooks <= 1} onClick={() => void saveSettings({ yearlyBooks: yearlyBooks - 1 })}><Minus size={14} /></IconButton><IconButton label="Raise the yearly target" className="!size-8 !text-[#3a2a20] hover:!bg-black/10" onClick={() => void saveSettings({ yearlyBooks: yearlyBooks + 1 })}><Plus size={14} /></IconButton></span>
          </div>
          <div className="flex items-end gap-4">{reading.slice(0, 3).map(b => <span key={b.id} className="max-sm:[&:nth-child(n+3)]:hidden"><Cover book={b} width={92} /></span>)}<Plant /><Candle /></div>
        </div>
        <Plank />
        <ul aria-label="Finished books" className="flex flex-wrap items-end px-4 sm:px-8" style={{ minHeight: ROW, backgroundImage: 'linear-gradient(transparent 168px,#a8754c 168px,#7d5035 184px)', backgroundSize: `100% ${ROW}px` }}>
          {done.map(b => (
            <li key={b.id} className="flex items-end pb-4" style={{ height: ROW }}>
              <motion.button type="button" aria-label={`${b.title}${b.author ? ` by ${b.author}` : ''}`} title={b.title} onClick={() => setForm({ book: b })} whileHover={{ y: -14 }} whileFocus={{ y: -14 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="rounded-sm"><Spine book={b} /></motion.button>
            </li>
          ))}
          <li aria-hidden className="ml-auto flex items-end pb-4" style={{ height: ROW }}><Cat /></li>
        </ul>
      </section>
      {reading.length > 0 && <><h2 className="mb-3 mt-6 text-3xl">Reading now</h2><ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{reading.map(b => <Reading key={b.id} book={b} onEdit={() => setForm({ book: b })} />)}</ul></>}
      {!books.length && <p className="mt-4 text-center text-muted">The shelves are ready. Add the book you are reading, or one you loved.</p>}
      {form && <BookForm book={form.book} onClose={() => setForm(null)} />}
    </>
  )
}
