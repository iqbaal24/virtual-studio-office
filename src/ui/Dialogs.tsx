import { useEffect, useRef, useState } from 'react'
import { Check, Plus, Trash2, X } from 'lucide-react'
import { MEMBER, STATUS, type MemberId } from '../data/team'
import { drawScreen } from '../scene/textures'
import { activityOf, useOffice } from '../store'
import { Avatar, Badge, Btn, Title } from './bits'

const close = () => useOffice.setState({ dialog: null })
export function Dialogs() {
  const d = useOffice((s) => s.dialog), box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!d) return; const prev = document.activeElement as HTMLElement | null; box.current?.focus(); return () => prev?.focus?.() }, [d])
  if (!d) return null
  return (
    <div className="absolute inset-0 z-40 grid place-items-center overflow-y-auto bg-black/40 p-4" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={d.kind === 'board' ? 'Catatan tim' : 'Layar kerja'} className={`relative w-full rounded-2xl bg-panel p-5 shadow-2xl outline-none ${d.kind === 'board' ? 'max-w-md' : 'max-w-3xl'}`}>
        <button onClick={close} aria-label="Tutup" className="absolute right-3 top-3 grid size-11 place-items-center rounded-lg text-mute hover:bg-soft"><X size={20} /></button>
        {d.kind === 'board' ? <Board /> : <ScreenView id={d.id} />}
      </div>
    </div>
  )
}
function ScreenView({ id }: { id: MemberId }) {
  const ref = useRef<HTMLCanvasElement>(null), s = useOffice()
  useEffect(() => {
    const g = ref.current!.getContext('2d')!; let r = 0
    const f = () => { const st = useOffice.getState(); drawScreen(g, id, performance.now() / 1000, st.status[id], st.names[id]); r = requestAnimationFrame(f) }
    f(); return () => cancelAnimationFrame(r)
  }, [id])
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 pr-12"><Avatar id={id} size={48} /><div><h2 className="text-lg font-semibold leading-tight">Layar {s.names[id]}</h2><p className="text-sm text-mute">{MEMBER[id].role}, {activityOf(s, id).toLowerCase()}</p></div></div>
      <canvas ref={ref} width={1536} height={864} className="w-full rounded-lg" />
      <div className="flex flex-wrap items-center gap-3"><Badge s={s.status[id]} />{s.status[id] !== 'working' && <span className="text-sm text-mute">Layar terkunci karena sedang {STATUS[s.status[id]].hint.toLowerCase()}.</span>}<Btn className="ml-auto" kind="solid" onClick={() => { close(); s.select(id) }}>Buka profil</Btn></div>
    </div>
  )
}
function Board() {
  const notes = useOffice((s) => s.notes), { setNotes } = useOffice.getState(), [text, setText] = useState('')
  const add = () => { const t = text.trim(); if (!t || notes.length >= 6) return; setNotes([...notes, { id: Date.now(), text: t, done: false }]); setText('') }
  return (
    <div className="flex flex-col gap-4">
      <Title sub="Perubahan langsung terlihat di whiteboard. Maksimal enam catatan.">Catatan tim</Title>
      <ul className="flex flex-col gap-1">{notes.map((n) => (
        <li key={n.id} className="flex items-center gap-2">
          <button role="checkbox" aria-checked={n.done} aria-label={`Tandai selesai: ${n.text}`} onClick={() => setNotes(notes.map((x) => x.id === n.id ? { ...x, done: !x.done } : x))} className="grid size-11 shrink-0 place-items-center"><i className={`grid size-6 place-items-center rounded-md border-2 ${n.done ? 'border-accent bg-accent text-on' : 'border-mute'}`}>{n.done && <Check size={16} strokeWidth={3} />}</i></button>
          <span className={`min-w-0 flex-1 break-words ${n.done ? 'text-mute line-through' : ''}`}>{n.text}</span>
          <button aria-label={`Hapus: ${n.text}`} onClick={() => setNotes(notes.filter((x) => x.id !== n.id))} className="grid size-11 shrink-0 place-items-center rounded-lg text-mute hover:bg-soft"><Trash2 size={17} /></button>
        </li>))}{!notes.length && <li className="text-sm text-mute">Belum ada catatan. Tulis yang pertama di bawah.</li>}</ul>
      <form onSubmit={(e) => { e.preventDefault(); add() }} className="flex gap-2"><input id="note-new" aria-label="Catatan baru" value={text} onChange={(e) => setText(e.target.value)} maxLength={46} placeholder="Tulis catatan" className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-transparent px-3" /><Btn type="submit" kind="solid" disabled={!text.trim() || notes.length >= 6} className="disabled:opacity-45"><Plus size={18} />Tambah</Btn></form>
    </div>
  )
}
