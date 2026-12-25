import { IDS, type MemberId, type Status } from '../data/team'

export type DiscordStatus = 'online' | 'idle' | 'dnd' | 'offline'
export type Target = Status | 'creative'
export interface Activity { type: number; name: string; state?: string | null; details?: string | null }
export interface Presence {
  discord_status: DiscordStatus
  discord_user: { id: string; username: string; global_name?: string | null; avatar?: string | null }
  activities?: Activity[]
  listening_to_spotify?: boolean
  spotify?: { song: string; artist: string } | null
}
export interface Config {
  anggota: Record<MemberId, string>
  status: Record<DiscordStatus | 'game' | 'streaming', Target>
  aplikasiKerja: string[]
  server: string
}
export const DEFAULTS: Config = {
  anggota: { manager: '', designer: '', frontend: '', backend: '', creator: '' },
  status: { online: 'working', idle: 'away', dnd: 'meeting', offline: 'away', game: 'gaming', streaming: 'creative' },
  aplikasiKerja: ['Visual Studio Code', 'Code', 'Cursor', 'Figma'],
  server: 'wss://api.lanyard.rest/socket',
}
export const TARGETS: Target[] = ['working', 'available', 'meeting', 'break', 'gaming', 'away', 'creative']
export const validId = (s: unknown): s is string => typeof s === 'string' && /^\d{17,20}$/.test(s)

/** ID Discord tiap anggota; isian di browser ini didahulukan, dan ID kembar hanya berlaku bagi anggota pertama. */
export function linkedIds(local: Partial<Record<MemberId, string>>, anggota: Config['anggota']): Partial<Record<MemberId, string>> {
  const out: Partial<Record<MemberId, string>> = {}, used = new Set<string>()
  for (const id of IDS) { const v = local[id] ?? anggota[id]; if (validId(v) && !used.has(v)) { used.add(v); out[id] = v } }
  return out
}

/** Menerjemahkan presence Discord menjadi tujuan karakter dan kalimat aktivitas. */
export function interpret(p: Presence, c: Config): { target: Target; text: string } {
  const s = p.discord_status, acts = p.activities ?? []
  if (s === 'offline') return { target: c.status.offline, text: 'Offline di Discord' }
  const live = acts.find((a) => a.type === 1), app = acts.filter((a) => a.type === 0)
  const work = app.find((a) => c.aplikasiKerja.some((n) => n.toLowerCase() === a.name.toLowerCase())), game = app.find((a) => a !== work)
  if (live) return { target: c.status.streaming, text: `Streaming ${live.details || live.name}` }
  if (s === 'online' || s === 'dnd') {
    if (work) return { target: 'working', text: `Bekerja di ${work.name}` }
    if (game) return { target: c.status.game, text: `Bermain ${game.name}` }
  }
  const target = c.status[s]
  if (s === 'idle') return { target, text: 'Idle di Discord' }
  if (p.listening_to_spotify && p.spotify) return { target, text: `Mendengarkan ${p.spotify.song}` }
  const watch = acts.find((a) => a.type === 3)
  if (watch) return { target, text: `Menonton ${watch.name}` }
  const custom = acts.find((a) => a.type === 4)?.state?.trim()
  return { target, text: custom || (s === 'dnd' ? 'Jangan diganggu' : 'Online di Discord') }
}

/** Menggabungkan discord.json dengan nilai bawaan; isian yang salah tulis diabaikan. */
export function readConfig(raw: unknown): Config {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Config, never>>
  const c = structuredClone(DEFAULTS), a = (r.anggota ?? {}) as Record<string, unknown>, st = (r.status ?? {}) as Record<string, Target>
  for (const k of Object.keys(c.anggota) as MemberId[]) if (validId(a[k])) c.anggota[k] = a[k] as string
  for (const k of Object.keys(c.status) as (keyof Config['status'])[]) if (TARGETS.includes(st[k])) c.status[k] = st[k]
  if (Array.isArray(r.aplikasiKerja)) c.aplikasiKerja = (r.aplikasiKerja as unknown[]).filter((x): x is string => typeof x === 'string')
  if (typeof r.server === 'string' && /^wss?:\/\//.test(r.server)) c.server = r.server
  return c
}

export type Link = 'off' | 'connecting' | 'on' | 'error'
/** Koneksi ke Lanyard dengan heartbeat dan sambung ulang otomatis. Mengembalikan fungsi untuk memutus. */
export function connect(url: string, ids: string[], on: { link: (l: Link) => void; init: (all: Record<string, Presence>) => void; update: (p: Presence) => void }) {
  let ws: WebSocket | null = null, beat = 0, retry = 0, tries = 0, closed = false
  const open = () => {
    on.link(tries > 1 ? 'error' : 'connecting')
    try { ws = new WebSocket(url) } catch { on.link('error'); return }
    ws.onmessage = (e) => {
      let m: { op: number; t?: string; d?: unknown }
      try { m = JSON.parse(String(e.data)) } catch { return }
      if (m.op === 1) {
        const every = (m.d as { heartbeat_interval?: number })?.heartbeat_interval || 30000
        clearInterval(beat); beat = window.setInterval(() => ws?.readyState === 1 && ws.send('{"op":3}'), every)
        ws!.send(JSON.stringify({ op: 2, d: { subscribe_to_ids: ids } }))
      } else if (m.op === 0 && m.t === 'INIT_STATE') { tries = 0; on.link('on'); on.init(m.d as Record<string, Presence>) }
      else if (m.op === 0 && m.t === 'PRESENCE_UPDATE') on.update(m.d as Presence)
    }
    ws.onclose = () => { clearInterval(beat); if (closed) return; tries++; on.link(tries > 1 ? 'error' : 'connecting'); retry = window.setTimeout(open, Math.min(30000, 1000 * 2 ** tries)) }
  }
  open()
  return () => { closed = true; clearInterval(beat); clearTimeout(retry); ws?.close() }
}
