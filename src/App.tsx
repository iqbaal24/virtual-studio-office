import { Component, useEffect, useState, type ReactNode } from 'react'
import { ArrowDownToLine, Coffee, Gamepad2, LayoutDashboard, Map as MapIcon, Minus, Monitor, MousePointerClick, PanelRight, Plus, Presentation, RotateCcw, RotateCw, Home, Settings as Gear, Users, X } from 'lucide-react'
import type { Status } from './data/team'
import { useDiscord } from './discord/useDiscord'
import { loadModels } from './scene/characters'
import { Labels } from './scene/Labels'
import Scene from './scene/Scene'
import { sim } from './sim/sim'
import { useOffice, type View } from './store'
import { Logo } from './ui/bits'
import { Dialogs } from './ui/Dialogs'
import { OfficeMap } from './ui/OfficeMap'
import { Panel } from './ui/Panel'

const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()

function Fallback() {
  return <div className="flex h-full flex-col items-center gap-4 overflow-y-auto p-4 pb-24"><p className="max-w-prose rounded-xl bg-panel px-4 py-3 text-center text-sm">Browser ini tidak dapat menampilkan 3D, jadi kantor ditampilkan sebagai denah. Semua status dan perpindahan tetap berfungsi. Untuk tampilan 3D, aktifkan akselerasi grafis (WebGL).</p><div className="w-full max-w-3xl shrink-0"><OfficeMap big /></div></div>
}
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <Fallback /> : this.props.children }
}

const NAV: [View, string, typeof Users][] = [['dashboard', 'Dashboard', LayoutDashboard], ['team', 'Team Members', Users], ['map', 'Office Map', MapIcon], ['settings', 'Settings', Gear]]

export default function App() {
  const s = useOffice(), [fonts, setFonts] = useState(false)
  useDiscord()
  useEffect(() => {
    const t = setTimeout(() => setFonts(true), 1500)
    Promise.all(['700 20px "Hanken Grotesk"', '500 20px "Hanken Grotesk"', '700 20px "Comic Neue"'].map((f) => document.fonts.load(f))).catch(() => {}).finally(() => setFonts(true))
    loadModels().then(() => useOffice.setState({ ready: true }))
    let r = 0, last = performance.now()
    const f = (n: number) => { for (let d = Math.min(0.25, (n - last) / 1000); d > 0; d -= 0.05) sim.step(Math.min(d, 0.05)); last = n; r = requestAnimationFrame(f) }
    r = requestAnimationFrame(f)
    const key = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; const x = useOffice.getState(); if (x.dialog) useOffice.setState({ dialog: null }); else if (x.steer) useOffice.setState({ steer: false }); else x.select(null) }
    addEventListener('keydown', key)
    return () => { clearTimeout(t); cancelAnimationFrame(r); removeEventListener('keydown', key) }
  }, [])
  useEffect(() => { // aktivitas otomatis
    if (!s.settings.auto) return
    const t = setInterval(() => {
      const x = useOffice.getState(); if (x.meeting) return
      const id = x.team[Math.floor(Math.random() * x.team.length)]; if (!id || x.moving[id] || x.selected === id || x.discord[id]) return
      x.setStatus(id, x.status[id] === 'working' ? (['available', 'away', 'break', 'gaming'] as Status[])[Math.floor(Math.random() * 4)] : 'working')
    }, 12000)
    return () => clearInterval(t)
  }, [s.settings.auto])
  useEffect(() => { // slide rapat berganti sendiri
    if (!s.meeting?.since) return
    const t = setInterval(() => useOffice.setState((x) => ({ meeting: x.meeting && { ...x.meeting, slide: (x.meeting.slide + 1) % 3 } })), 9000)
    return () => clearInterval(t)
  }, [s.meeting?.since])
  useEffect(() => { if (!s.toast) return; const t = setTimeout(() => useOffice.setState({ toast: null }), 3200); return () => clearTimeout(t) }, [s.toast])

  const show = fonts && s.ready && s.synced
  return (
    <div className="flex h-full flex-col">
      <Header />
      <div className="relative flex min-h-0 flex-1 flex-col sm:flex-row">
        <nav aria-label="Navigasi utama" className="z-30 order-last flex shrink-0 border-t border-line bg-panel sm:order-first sm:w-[88px] sm:flex-col sm:gap-1 sm:border-r sm:border-t-0 sm:p-2">
          {NAV.map(([v, t, I]) => { const on = s.view === v && s.panel; return <button key={v} onClick={() => s.open(v)} aria-current={on ? 'page' : undefined} className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 px-1 text-center text-[13px] font-medium leading-tight sm:min-h-[68px] sm:flex-none sm:rounded-xl ${on ? 'bg-accent text-on' : 'text-mute hover:bg-soft hover:text-ink'}`}><I size={21} />{t}</button> })}
        </nav>
        <main className={`relative min-h-0 min-w-0 flex-1 overflow-hidden sky-${s.settings.light}`}>
          {show && (webgl ? <Guard><Scene /><Labels /></Guard> : <Fallback />)}
          {!show && <div className="absolute inset-0 grid place-content-center gap-3 text-center text-[#13233f]" role="status"><b className="text-xl">Menyiapkan kantor</b><div className="h-2 w-56 overflow-hidden rounded-full bg-white/60"><i className="block h-full bg-[#2a4fc0] transition-[width]" style={{ width: `${s.loaded * 20}%` }} /></div><span className="text-sm">{s.loaded * 20}% siap</span></div>}
          {show && <Controls />}
          {s.steer && s.selected && <div className="absolute inset-x-0 top-3 z-20 flex justify-center px-3"><div className="flex items-center gap-2 rounded-xl bg-[#141a26] py-1 pl-4 pr-1 text-sm text-white shadow-lg"><MousePointerClick size={17} />Klik lantai untuk mengarahkan {s.names[s.selected]}<button onClick={() => useOffice.setState({ steer: false })} aria-label="Selesai mengarahkan" className="grid size-10 place-items-center rounded-lg hover:bg-white/15"><X size={18} /></button></div></div>}
          <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center px-3">{s.toast && <div key={s.toast.id} className="rounded-xl bg-[#141a26] px-4 py-2.5 text-sm text-white shadow-lg">{s.toast.text}</div>}</div>
        </main>
        {s.panel && <Panel />}
        <Dialogs />
      </div>
    </div>
  )
}

function Header() {
  const office = useOffice((s) => s.settings.office), m = useOffice((s) => s.meeting), panel = useOffice((s) => s.panel), end = useOffice.getState().toggleMeeting, [now, tick] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => tick(Date.now()), 1000); return () => clearInterval(t) }, [])
  const e = m ? Math.max(0, Math.floor((now - m.since) / 1000)) : 0
  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-panel px-4">
      <Logo /><div className="min-w-0 leading-tight"><h1 className="truncate font-semibold">Virtual Studio Office</h1><p className="truncate text-[13px] text-mute">{office}</p></div>
      <div className="ml-auto flex items-center gap-3">
        {m && <button onClick={end} className="flex min-h-10 items-center gap-2 rounded-lg bg-[#8a4fd0] px-3 text-sm font-medium text-white"><span className="tabular-nums">{String(Math.floor(e / 60)).padStart(2, '0')}:{String(e % 60).padStart(2, '0')}</span><span className="max-sm:hidden">Akhiri rapat</span><X size={16} className="sm:hidden" /></button>}
        <time className="text-sm tabular-nums text-mute max-sm:hidden">{new Date(now).toLocaleString('id-ID', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}</time>
        <button onClick={() => useOffice.setState({ panel: !panel, steer: false })} aria-pressed={panel} aria-label="Tampilkan panel" title="Tampilkan panel" className="grid size-11 place-items-center rounded-lg hover:bg-soft"><PanelRight size={20} /></button>
      </div>
    </header>
  )
}

function Controls() {
  const s = useOffice(), b = 'grid size-11 shrink-0 place-items-center rounded-lg hover:bg-soft', w = 'flex h-11 shrink-0 items-center gap-2 rounded-lg px-2.5 text-sm font-medium hover:bg-soft'
  const cam: [string, typeof Plus, () => void][] = [
    ['Putar kiri', RotateCw, () => s.cam({ kind: 'orbit', d: -Math.PI / 6 })], ['Putar kanan', RotateCcw, () => s.cam({ kind: 'orbit', d: Math.PI / 6 })],
    ['Perkecil', Minus, () => s.cam({ kind: 'zoom', f: 1.25 })], ['Perbesar', Plus, () => s.cam({ kind: 'zoom', f: 0.8 })],
    ['Lihat dari atas', ArrowDownToLine, () => s.cam({ kind: 'shot', shot: 'atas' })], ['Pandangan awal', Home, () => s.cam({ kind: 'shot', shot: 'awal' })],
  ]
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-2">
      <div role="toolbar" aria-label="Kontrol kamera dan interaksi" className="pointer-events-auto flex max-w-full items-center overflow-x-auto rounded-2xl bg-panel p-1 shadow-xl shadow-black/20">
        {webgl && <>{cam.map(([t, I, f]) => <button key={t} onClick={f} aria-label={t} title={t} className={b}><I size={19} /></button>)}<i className="mx-1 h-6 w-px shrink-0 bg-line" /></>}
        <button onClick={s.toggleMeeting} title={s.meeting ? 'Akhiri rapat' : 'Mulai rapat'} aria-label={s.meeting ? 'Akhiri rapat' : 'Mulai rapat'} className={w}><Presentation size={19} /><span className="max-xl:hidden">{s.meeting ? 'Akhiri rapat' : 'Mulai rapat'}</span></button>
        <button onClick={s.rest} title={s.selected ? `Istirahatkan ${s.names[s.selected]}` : 'Istirahat bersama'} aria-label="Istirahat" className={w}><Coffee size={19} /><span className="max-xl:hidden">Istirahat</span></button>
        <button onClick={s.play} title={s.selected ? `Ajak ${s.names[s.selected]} main game` : 'Main game bersama'} aria-label="Gaming" className={w}><Gamepad2 size={19} /><span className="max-xl:hidden">Gaming</span></button>
        <button onClick={() => s.all('working', 'Semua kembali bekerja')} title="Semua kembali bekerja" aria-label="Semua kembali bekerja" className={w}><Monitor size={19} /><span className="max-xl:hidden">Bekerja</span></button>
      </div>
    </div>
  )
}
