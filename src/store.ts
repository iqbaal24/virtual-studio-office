import { create } from 'zustand'
import { IDS, MEMBER, PLACE, STATUS, TEAM, type MemberId, type Place, type Status } from './data/team'
import { sim } from './sim/sim'
import type { Pt } from './sim/pathfinding'
import { DEFAULTS, linkedIds, type Config, type DiscordStatus, type Link, type Target } from './discord/presence'

export type View = 'dashboard' | 'team' | 'map' | 'settings'
export type Light = 'siang' | 'sore' | 'malam'
export type Quality = 'ringan' | 'standar' | 'tinggi'
export type Shot = 'awal' | 'atas' | 'workspace' | 'meeting' | 'creative' | 'lounge' | 'coffee' | 'collab' | 'gaming'
export interface Note { id: number; text: string; done: boolean }
export interface Settings { light: Light; quality: Quality; labels: boolean; auto: boolean; office: string }
export type CameraCmd = { n: number } & ({ kind: 'shot'; shot: Shot } | { kind: 'orbit'; d: number } | { kind: 'zoom'; f: number })

const KEY = 'virtual-studio-office-v1'
const load = (): { settings?: Partial<Settings>; notes?: Note[]; names?: Partial<Record<MemberId, string>>; discord?: Partial<Record<MemberId, string>> } => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
const saved = load()
const each = <T,>(f: (id: MemberId) => T) => Object.fromEntries(IDS.map((id) => [id, f(id)])) as Record<MemberId, T>
const teamOf = (local: Partial<Record<MemberId, string>>, c: Config) => { const l = linkedIds(local, c.anggota); return IDS.filter((id) => l[id]) }
const clock = () => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

export interface Linked { online: DiscordStatus; text: string; status: Status; target: Target; avatar: string | null }
interface State {
  discord: Partial<Record<MemberId, Linked>>; discordLink: Link; discordMissing: MemberId[]; discordConfig: Config
  discordLocal: Partial<Record<MemberId, string>>; customNames: MemberId[]
  team: MemberId[] // anggota yang punya ID Discord; hanya mereka yang tampil
  synced: boolean // data Discord pertama sudah diterima (atau menyerah menunggu); sebelum itu nama contoh jangan ditampilkan
  ready: boolean; loaded: number; failed: MemberId[]
  names: Record<MemberId, string>
  status: Record<MemberId, Status>; place: Record<MemberId, Place>; moving: Record<MemberId, boolean>
  hovered: MemberId | null; hint: { text: string; at: [number, number, number] } | null
  selected: MemberId | null; view: View; panel: boolean; steer: boolean; follow: boolean
  meeting: { since: number; before: Record<MemberId, Status>; slide: number } | null
  dialog: { kind: 'screen'; id: MemberId } | { kind: 'board' } | null
  notes: Note[]; log: { id: number; time: string; text: string }[]; toast: { id: number; text: string } | null
  settings: Settings; camera: CameraCmd | null; pin: (Pt & { n: number }) | null
  setStatus: (id: MemberId, s: Status, quiet?: boolean) => void
  goTo: (id: MemberId, p: Exclude<Place, 'free'>) => void
  walkTo: (id: MemberId, p: Pt) => void
  all: (s: Status, text: string) => void
  toggleMeeting: () => void; rest: () => void; play: () => void
  select: (id: MemberId | null) => void; open: (v: View) => void
  rename: (id: MemberId, name: string) => void
  setNotes: (n: Note[]) => void; patch: (s: Partial<Settings>) => void
  cam: (c: { kind: 'shot'; shot: Shot } | { kind: 'orbit'; d: number } | { kind: 'zoom'; f: number }) => void
  say: (text: string) => void; note: (text: string) => void
}
let uid = 1
const EMPTY = 'Belum ada anggota dengan ID Discord'

export const useOffice = create<State>((set, get) => {
  const move = (id: MemberId, status: Status, place: Exclude<Place, 'free'>) => {
    sim.goTo(id, place)
    set((s) => ({ status: { ...s.status, [id]: status }, place: { ...s.place, [id]: place }, moving: { ...s.moving, [id]: sim.get(id).phase !== 'settled' } }))
  }
  /** Mengubah status seseorang secara manual saat rapat berarti ia keluar dari rapat itu. */
  const leaveMeeting = () => { if (get().meeting && !get().team.some((id) => get().status[id] === 'meeting')) set({ meeting: null }) }
  return {
    team: teamOf(saved.discord ?? {}, DEFAULTS), synced: false, ready: false, loaded: 0, failed: [],
    discord: {}, discordLink: 'off', discordMissing: [], discordConfig: DEFAULTS, discordLocal: saved.discord ?? {}, customNames: IDS.filter((id) => saved.names?.[id] && saved.names[id] !== MEMBER[id].name),
    names: each((id) => saved.names?.[id] || MEMBER[id].name),
    status: each(() => 'working'), place: each(() => 'desk'), moving: each(() => false),
    hovered: null, hint: null, selected: null, view: 'team', panel: typeof innerWidth === 'number' && innerWidth >= 1024, steer: false, follow: false,
    meeting: null, dialog: null,
    notes: saved.notes ?? [
      { id: 1, text: 'Finalisasi alur onboarding', done: true }, { id: 2, text: 'Uji tampilan di tablet', done: false },
      { id: 3, text: 'Tulis naskah video peluncuran', done: false }, { id: 4, text: 'Tambah indeks tabel pesanan', done: false },
    ],
    log: [{ id: 0, time: clock(), text: 'Kantor dibuka, semua orang di meja masing-masing' }], toast: null,
    settings: { light: 'siang', quality: 'standar', labels: true, auto: false, office: 'Studio Arunika', ...saved.settings },
    camera: null, pin: null,

    setStatus: (id, status, quiet) => {
      move(id, status, STATUS[status].place)
      if (!quiet) { get().note(`${get().names[id]} mengubah status ke ${STATUS[status].label}`) }
      leaveMeeting()
    },
    goTo: (id, place) => {
      move(id, PLACE[place].status, place)
      get().note(`${get().names[id]} menuju ${PLACE[place].label.toLowerCase()}`)
      leaveMeeting()
    },
    walkTo: (id, p) => {
      const q = sim.walkTo(id, p)
      if (!q) return
      set((s) => ({ status: { ...s.status, [id]: s.status[id] === 'away' ? 'away' : 'available' }, place: { ...s.place, [id]: 'free' }, moving: { ...s.moving, [id]: true }, pin: { ...q, n: uid++ } }))
      get().note(`${get().names[id]} berjalan ke titik yang dipilih`)
      leaveMeeting()
    },
    all: (status, text) => { if (!get().team.length) { get().say(EMPTY); return } get().team.forEach((id) => move(id, status, STATUS[status].place)); set({ meeting: null }); get().note(text); get().say(text) },
    toggleMeeting: () => {
      const { meeting, status, team } = get()
      if (meeting) {
        team.forEach((id) => { if (get().status[id] === 'meeting') { const b = meeting.before[id]; const back = b === 'meeting' ? 'working' : b; move(id, back, STATUS[back].place) } })
        set({ meeting: null }); get().note('Rapat selesai, tim kembali ke aktivitas sebelumnya'); get().say('Rapat selesai')
      } else if (!team.length) get().say(EMPTY)
      else {
        const before = { ...status }
        team.forEach((id) => move(id, 'meeting', 'meeting'))
        set({ meeting: { since: Date.now(), before, slide: 0 } }); get().note('Rapat tim dimulai'); get().say('Rapat dimulai, tim menuju ruang meeting')
        get().cam({ kind: 'shot', shot: 'meeting' })
      }
    },
    rest: () => {
      const id = get().selected
      if (id) { get().setStatus(id, 'break'); get().say(`${get().names[id]} istirahat di lounge`) } else get().all('break', 'Seluruh tim istirahat di lounge')
    },
    play: () => {
      const id = get().selected
      if (id) { get().setStatus(id, 'gaming'); get().say(`${get().names[id]} menuju gaming station`) } else get().all('gaming', 'Seluruh tim main game bersama')
    },
    select: (id) => set((s) => ({ selected: id, steer: false, follow: id ? s.follow : false, view: id ? 'team' : s.view, panel: id ? true : s.panel })),
    open: (view) => set((s) => ({ view, panel: s.view === view && s.panel && !s.selected ? false : true, selected: null, steer: false, follow: false })),
    rename: (id, name) => set((s) => ({ names: { ...s.names, [id]: name.slice(0, 18) }, customNames: [...new Set([...s.customNames, id])] })),
    setNotes: (notes) => set({ notes }),
    patch: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
    cam: (c) => set((s) => ({ camera: { ...c, n: uid++ }, follow: c.kind === 'shot' ? false : s.follow })),
    say: (text) => set({ toast: { id: uid++, text } }),
    note: (text) => set((s) => ({ log: [{ id: uid++, time: clock(), text }, ...s.log].slice(0, 30) })),
  }
})

sim.setPresent(useOffice.getState().team)
useOffice.subscribe((s, p) => { // ID Discord berubah: tampilkan atau keluarkan anggota
  if (s.discordLocal === p.discordLocal && s.discordConfig === p.discordConfig) return
  const team = teamOf(s.discordLocal, s.discordConfig)
  if (team.join() === s.team.join()) return
  sim.setPresent(team)
  const fresh = <T,>(old: Record<MemberId, T>, v: T) => each((id) => (team.includes(id) && s.team.includes(id) ? old[id] : v))
  const gone = (id: MemberId | null) => !!id && !team.includes(id)
  useOffice.setState({
    team, status: fresh<Status>(s.status, 'working'), place: fresh<Place>(s.place, 'desk'), moving: fresh(s.moving, false),
    ...(gone(s.selected) ? { selected: null, steer: false, follow: false } : {}), ...(gone(s.hovered) ? { hovered: null } : {}),
    ...(s.dialog?.kind === 'screen' && gone(s.dialog.id) ? { dialog: null } : {}),
    ...(s.meeting && !team.some((id) => s.team.includes(id) && s.status[id] === 'meeting') ? { meeting: null } : {}),
  })
})
sim.onArrive = (id) => useOffice.setState((s) => ({ moving: { ...s.moving, [id]: false } }))
useOffice.subscribe((s, p) => {
  if (s.settings === p.settings && s.notes === p.notes && s.names === p.names && s.discordLocal === p.discordLocal) return
  try { localStorage.setItem(KEY, JSON.stringify({ settings: s.settings, notes: s.notes, names: Object.fromEntries(s.customNames.map((id) => [id, s.names[id]])), discord: s.discordLocal })) } catch { /* penyimpanan browser tidak tersedia */ }
})

/** Kalimat aktivitas yang ditampilkan di panel. */
export function activityOf(s: Pick<State, 'place' | 'moving' | 'status' | 'discord'>, id: MemberId) {
  const p = s.place[id], d = s.discord[id]
  if (s.moving[id]) return p === 'free' ? 'Berjalan di kantor' : `Menuju ${PLACE[p].label.toLowerCase()}`
  if (d && d.status === s.status[id]) return d.text
  if (p === 'desk') return MEMBER[id].activity
  if (p === 'meeting') return id === 'manager' ? 'Memimpin rapat' : 'Mengikuti rapat'
  return { lounge: 'Bersantai di sofa', gaming: 'Bermain game', coffee: 'Mengambil kopi', collab: 'Berdiskusi di meja kolaborasi', creative: 'Sesi di creative studio', free: 'Berdiri di kantor' }[p]
}
export { TEAM }
