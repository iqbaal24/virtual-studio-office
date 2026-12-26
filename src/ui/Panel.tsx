import { useState } from 'react'
import { ArrowLeft, ChevronRight, Coffee, Footprints, Gamepad2, MapPin, Monitor, MousePointerClick, Presentation, Sofa, Users, Video, X } from 'lucide-react'
import { IDS, MEMBER, PLACE, STATUS, STATUSES, type MemberId, type Place } from '../data/team'
import { ZONES } from '../sim/layout'
import { activityOf, useOffice, type Light, type Quality, type Shot } from '../store'
import { validId } from '../discord/presence'
import { Avatar, Badge, Btn, Dot, H3, Title } from './bits'
import { OfficeMap } from './OfficeMap'

const ICON = { desk: Monitor, collab: Users, meeting: Presentation, lounge: Sofa, creative: Video, gaming: Gamepad2, coffee: Coffee }

export function Panel() {
  const view = useOffice((s) => s.view), sel = useOffice((s) => s.selected), synced = useOffice((s) => s.synced)
  return (
    <aside aria-label="Panel informasi" className="absolute inset-x-0 bottom-0 z-30 flex max-h-[58%] flex-col rounded-t-2xl bg-panel shadow-2xl sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-3 sm:max-h-[64%] sm:w-72 sm:rounded-2xl lg:static lg:max-h-none lg:w-80 lg:shrink-0 lg:rounded-none lg:border-l lg:border-line lg:shadow-none">
      <button onClick={() => useOffice.setState({ panel: false, steer: false })} aria-label="Tutup panel" title="Tutup panel" className="absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-lg text-mute hover:bg-soft"><X size={20} /></button>
      <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain p-4 pt-5">{!synced && view !== 'settings' ? <p className="pr-10 text-sm text-mute" role="status">Memuat anggota dari Discord…</p> : sel ? <Profile id={sel} /> : { dashboard: <Dashboard />, team: <Team />, map: <MapView />, settings: <SettingsView /> }[view]}</div>
    </aside>
  )
}

function Row({ id }: { id: MemberId }) {
  const s = useOffice()
  return (
    <button onClick={() => s.select(id)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-soft">
      <Avatar id={id} size={48} />
      <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><b className="truncate font-semibold">{s.names[id]}</b><Badge s={s.status[id]} /></span>
        <span className="block text-sm">{MEMBER[id].role}</span><span className="block truncate text-[13px] text-mute">{activityOf(s, id)}</span></span>
    </button>
  )
}
function Team() {
  const team = useOffice((s) => s.team)
  if (!team.length) return <><Title sub="Belum ada anggota. Isi ID Discord agar karakternya muncul di kantor.">Team Members</Title><Btn onClick={() => useOffice.getState().open('settings')}>Buka Settings</Btn></>
  return <><Title sub="Pilih anggota untuk melihat profil dan mengatur aktivitasnya.">Team Members</Title><div className="-mx-2 -mt-2 flex flex-col">{team.map((id) => <Row key={id} id={id} />)}</div></>
}

function Dashboard() {
  const s = useOffice(), n = (k: string) => s.team.filter((id) => s.status[id] === k).length
  return (
    <>
      <Title sub="Informasi kantor saat ini.">{s.settings.office}</Title>
      <div>
        <div className="flex h-3 overflow-hidden rounded-full">{STATUSES.map((k) => n(k) > 0 && <i key={k} style={{ width: `${(n(k) / s.team.length) * 100}%`, background: STATUS[k].color }} />)}</div>
        <ul className="mt-3 flex flex-col gap-2">{STATUSES.map((k) => <li key={k} className="flex items-center gap-2 text-sm"><Dot s={k} /><span className="flex-1">{STATUS[k].label}</span><span className="flex -space-x-2">{s.team.filter((id) => s.status[id] === k).map((id) => <Avatar key={id} id={id} size={26} className="ring-2 ring-panel" />)}</span><b className="w-4 text-right tabular-nums">{n(k)}</b></li>)}</ul>
      </div>
      <div className="grid grid-cols-2 gap-2"><Btn onClick={s.toggleMeeting} kind="solid">{s.meeting ? 'Akhiri rapat' : 'Mulai rapat'}</Btn><Btn onClick={() => useOffice.setState({ dialog: { kind: 'board' } })}>Catatan tim</Btn></div>
      <div className="flex flex-col gap-2"><H3>Aktivitas terbaru</H3><ol className="flex flex-col gap-2 text-sm">{s.log.slice(0, 9).map((l) => <li key={l.id} className="flex gap-3"><time className="shrink-0 tabular-nums text-mute">{l.time}</time><span>{l.text}</span></li>)}</ol></div>
    </>
  )
}
function MapView() {
  const s = useOffice()
  return (
    <>
      <Title sub="Pilih area untuk mengarahkan kamera ke sana.">Office Map</Title><OfficeMap />
      <ul className="-mx-2 flex flex-col">{ZONES.map((z) => {
        const here = s.team.filter((id) => s.place[id] === (z.id === 'workspace' ? 'desk' : z.id))
        return <li key={z.id}><button onClick={() => s.cam({ kind: 'shot', shot: z.id as Shot })} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-soft"><MapPin size={16} className="text-mute" /><span className="flex-1">{z.label}</span><span className="flex -space-x-2">{here.map((id) => <Avatar key={id} id={id} size={26} className="ring-2 ring-panel" />)}</span></button></li>
      })}</ul>
    </>
  )
}
function Seg<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void }) {
  return <fieldset className="flex flex-col gap-2"><legend className="mb-2 text-sm font-semibold">{label}</legend><div className="grid grid-cols-3 gap-1 rounded-xl bg-soft p-1">{options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => onPick(v)} className={`min-h-10 rounded-lg text-sm font-medium ${v === value ? 'bg-accent text-on' : 'hover:bg-line'}`}>{t}</button>)}</div></fieldset>
}
function Toggle({ label, hint, on, set }: { label: string; hint: string; on: boolean; set: (b: boolean) => void }) {
  return <button role="switch" aria-checked={on} onClick={() => set(!on)} className="flex w-full items-center gap-3 text-left"><span className="flex-1"><b className="block text-sm font-semibold">{label}</b><span className="text-[13px] text-mute">{hint}</span></span><i className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-line'}`}><i className={`absolute top-1 size-4 rounded-full bg-white shadow transition-[left] ${on ? 'left-6' : 'left-1'}`} /></i></button>
}
const LINK = { off: 'Belum ada akun yang dihubungkan.', connecting: 'Menghubungkan…', on: 'Tersambung. Status berubah otomatis.', error: 'Tidak bisa tersambung. Mencoba lagi secara berkala.' }
function DiscordSettings() {
  const s = useOffice(), [copied, setCopied] = useState('')
  const value = (id: MemberId) => s.discordLocal[id] ?? s.discordConfig.anggota[id]
  const copy = () => navigator.clipboard.writeText(JSON.stringify({ ...s.discordConfig, anggota: Object.fromEntries(IDS.map((id) => [id, validId(value(id)) ? value(id) : ''])) }, null, 2)).then(() => setCopied('Tersalin. Tempel ke discord.json di folder situs.'), () => setCopied('Browser menolak penyalinan.'))
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5">
      <div><H3>Discord</H3><p className="mt-1 text-[13px] text-mute" role="status">{LINK[s.discordLink]}</p></div>
      {IDS.map((id) => {
        const v = value(id), bad = !!v && !validId(v), dup = !!v && IDS.some((x) => x !== id && value(x) === v)
        const note = bad ? 'User ID berupa 17 sampai 20 angka' : dup ? 'ID ini dipakai dua kali' : s.discordMissing.includes(id) ? 'Akun ini belum masuk server Lanyard' : s.discord[id]?.text
        return <label key={id} className="flex flex-col gap-1 text-sm font-medium">{MEMBER[id].role}
          <input id={`discord-${id}`} inputMode="numeric" autoComplete="off" placeholder="Discord User ID" value={v} onChange={(e) => { const t = e.target.value.trim(); useOffice.setState((x) => ({ discordLocal: { ...x.discordLocal, [id]: t } })) }} className="min-h-11 rounded-lg border border-line bg-transparent px-3 font-normal" />
          {note && <span className="text-[13px] font-normal text-mute">{note}</span>}</label>
      })}
      <p className="text-[13px] text-mute">Hanya anggota dengan User ID yang muncul di kantor. Isian di sini hanya berlaku di browser ini. Agar berlaku bagi semua pengunjung, salin ke discord.json.</p>
      <Btn onClick={copy}>Salin untuk discord.json</Btn>{copied && <p className="text-[13px]" role="status">{copied}</p>}
    </section>
  )
}
function SettingsView() {
  const s = useOffice((x) => x.settings), { patch } = useOffice.getState()
  return (
    <>
      <Title sub="Tersimpan di browser ini.">Settings</Title>
      <Seg<Light> label="Pencahayaan" value={s.light} options={[['siang', 'Siang'], ['sore', 'Sore'], ['malam', 'Malam']]} onPick={(light) => patch({ light })} />
      <Seg<Quality> label="Kualitas grafis" value={s.quality} options={[['ringan', 'Ringan'], ['standar', 'Standar'], ['tinggi', 'Tinggi']]} onPick={(quality) => patch({ quality })} />
      <Toggle label="Label nama" hint="Nama dan jabatan di atas kepala" on={s.labels} set={(labels) => patch({ labels })} />
      <Toggle label="Aktivitas otomatis" hint="Tim sesekali berpindah sendiri" on={s.auto} set={(auto) => patch({ auto })} />
      <label className="flex flex-col gap-2 text-sm font-semibold">Nama kantor<input id="office-name" value={s.office} maxLength={28} onChange={(e) => patch({ office: e.target.value })} className="min-h-11 rounded-lg border border-line bg-transparent px-3 font-normal" /></label>
      <DiscordSettings />
    </>
  )
}

function Profile({ id }: { id: MemberId }) {
  const s = useOffice(), m = MEMBER[id]
  return (
    <>
      <button onClick={() => s.select(null)} className="-mb-2 -ml-1 flex min-h-11 items-center gap-1.5 self-start rounded-lg px-1 text-sm text-mute hover:text-ink"><ArrowLeft size={18} />Semua anggota</button>
      <div className="flex items-center gap-4"><Avatar id={id} size={84} /><div className="min-w-0"><input id={`name-${id}`} aria-label="Nama anggota" title="Ubah nama" value={s.names[id]} onChange={(e) => s.rename(id, e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) s.rename(id, m.name) }} className="-ml-1.5 w-full rounded-md border border-transparent bg-transparent px-1.5 text-xl font-semibold hover:border-line" /><p className="text-sm">{m.role}</p><p className="mt-1"><Badge s={s.status[id]} /></p></div></div>
      <p className="text-sm">{m.about} <span className="text-mute">Sekarang: {activityOf(s, id).toLowerCase()}.</span></p>
      <div className="flex flex-col gap-2"><H3>Status</H3><div className="grid grid-cols-2 gap-2">{STATUSES.map((k) => <button key={k} aria-pressed={s.status[id] === k} onClick={() => s.setStatus(id, k)} title={STATUS[k].hint} className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium ${s.status[id] === k ? 'bg-accent text-on' : 'bg-soft hover:bg-line'}`}><i className="size-2.5 rounded-full ring-2 ring-white" style={{ background: STATUS[k].color }} />{STATUS[k].label}</button>)}
        <Btn className="col-span-2" onClick={() => useOffice.setState({ dialog: { kind: 'screen', id } })}><Monitor size={16} />Layar</Btn></div></div>
      <div className="flex flex-col gap-2"><H3>Pindahkan ke</H3>
        <div className="grid grid-cols-2 gap-2">{(Object.keys(PLACE) as Exclude<Place, 'free'>[]).map((p) => { const I = ICON[p]; return <button key={p} aria-pressed={s.place[id] === p} onClick={() => s.goTo(id, p)} className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-left text-[13px] font-medium leading-tight last:col-span-2 ${s.place[id] === p ? 'outline-2 -outline-offset-2 outline-accent' : ''} bg-soft hover:bg-line`}><I size={16} className="shrink-0" />{PLACE[p].label}</button> })}</div>
        <div className="grid grid-cols-2 gap-2"><Btn kind={s.steer ? 'solid' : 'soft'} aria-pressed={s.steer} onClick={() => useOffice.setState({ steer: !s.steer, ...(innerWidth < 1024 && !s.steer ? { panel: false } : {}) })}><MousePointerClick size={16} />{s.steer ? 'Klik lantai' : 'Arahkan'}</Btn><Btn kind={s.follow ? 'solid' : 'soft'} aria-pressed={s.follow} onClick={() => useOffice.setState({ follow: !s.follow })}><Footprints size={16} />Ikuti</Btn></div>
      </div>
      <div className="flex flex-col gap-2"><H3>Pekerjaan</H3><ul className="flex flex-col gap-1.5 text-sm">{m.tasks.map((t) => <li key={t} className="flex gap-2"><ChevronRight size={16} className="mt-0.5 shrink-0 text-accent" />{t}</li>)}</ul></div>
      <p className="text-sm text-mute">Keahlian: {m.skills.join(', ')}</p>
    </>
  )
}
