import { IDS, type Clip, type MemberId, type Place } from '../data/team'
import { DESKS, PRESENTER, SPOTS, type Spot } from './layout'
import { clear, findPath, nearestFree, type Circle, type Pt } from './pathfinding'

export const SPEED = 1.3
const DOCK = 0.75
const GAP = 0.46 // jarak minimum saat berjalan
const AVOID = 0.58 // jarak yang diambil saat merencanakan jalur
type Phase = 'settled' | 'undock' | 'walk' | 'dock'

export interface Agent {
  id: MemberId; x: number; z: number; h: number; clip: Clip
  phase: Phase; k: number; path: Pt[]; place: Place; target: Spot; from: Spot
  wait: number; stuck: number; force: boolean; speed: number; h0: number
}

const atDesk = (id: MemberId): Omit<Agent, 'id'> => ({ x: DESKS[id].x, z: DESKS[id].z, h: DESKS[id].h, clip: DESKS[id].clip, phase: 'settled', k: 0, path: [], place: 'desk', target: DESKS[id], from: DESKS[id], wait: 0, stuck: 0, force: false, speed: 0, h0: 0 })
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * Simulasi pergerakan tim. Tidak bergantung pada React atau Three.js,
 * jadi dapat diuji sendiri dan nantinya dapat disinkronkan dari server.
 */
export class OfficeSim {
  private everyone: Agent[] = IDS.map((id) => ({ id, ...atDesk(id) }))
  /** Anggota yang hadir; yang tidak hadir tidak bergerak dan tidak menghalangi siapa pun. */
  agents: Agent[] = this.everyone
  onArrive: (id: MemberId) => void = () => {}
  get = (id: MemberId) => this.everyone.find((a) => a.id === id)!

  /** Menentukan siapa yang hadir. Anggota yang baru hadir mulai dari mejanya. */
  setPresent(ids: MemberId[]) {
    for (const a of this.everyone) if (ids.includes(a.id) && !this.agents.includes(a)) Object.assign(a, atDesk(a.id))
    this.agents = this.everyone.filter((a) => ids.includes(a.id))
  }

  goTo(id: MemberId, place: Exclude<Place, 'free'>) {
    const a = this.get(id)
    if (a.place === place) return
    let spot: Spot
    if (place === 'desk') spot = DESKS[id]
    else if (place === 'meeting' && id === 'manager') spot = PRESENTER
    else {
      const taken = new Set(this.agents.filter((b) => b !== a).map((b) => b.target))
      spot = SPOTS[place].find((s) => !taken.has(s)) ?? SPOTS[place][0]
    }
    this.assign(a, place, spot)
  }

  /** Mengirim ke titik lantai mana pun; titik yang terhalang digeser ke ruang kosong terdekat. */
  walkTo(id: MemberId, p: Pt): Pt | null {
    const a = this.get(id)
    const q = nearestFree(p, this.agents.filter((b) => b !== a).flatMap((b) => [{ x: b.target.x, z: b.target.z, r: 0.75 }, { x: b.target.ax ?? b.target.x, z: b.target.az ?? b.target.z, r: 0.55 }]))
    if (!q) return null
    this.assign(a, 'free', { ...q, h: NaN, clip: 'idle' })
    return q
  }

  private assign(a: Agent, place: Place, spot: Spot) {
    a.place = place; a.target = spot; a.stuck = 0
    if (a.phase === 'settled') { if (a.from.seat) { a.phase = 'undock'; a.k = 0; a.h0 = a.h } else this.plan(a) }
    else if (a.phase === 'dock') { if (a.from.seat) { a.phase = 'undock'; a.k = 1 - a.k } else this.plan(a) }
    else if (a.phase === 'walk') this.plan(a)
  }

  private others(a: Agent): Circle[] {
    return this.agents.flatMap((b) => { const q = b !== a && this.solid(b); return q ? [{ x: q.x, z: q.z, r: AVOID }] : [] })
  }

  private plan(a: Agent, avoid = true) {
    const goal = { x: a.target.ax ?? a.target.x, z: a.target.az ?? a.target.z }
    const path = findPath(a, goal, avoid ? this.others(a) : [])
    a.phase = 'walk'; a.wait = 0
    if (path) a.path = path
    else a.path = findPath(a, goal) ?? []
  }

  step(dt: number) {
    dt = Math.min(dt, 0.05)
    for (const a of this.agents) {
      if (a.phase === 'settled') continue
      if (a.phase === 'dock' || a.phase === 'undock') { this.dock(a, dt); continue }
      this.walk(a, dt)
    }
  }

  /** Titik yang ditempati seseorang bagi orang lain; saat bangkit dari kursi, itu adalah titik berdirinya. */
  private solid(b: Agent): Pt | null {
    if (b.phase === 'walk' || !b.from.seat) return b
    return b.phase === 'undock' && b.k > 0 ? { x: b.from.ax ?? b.x, z: b.from.az ?? b.z } : null
  }

  private dock(a: Agent, dt: number) {
    if (a.phase === 'undock' && a.k === 0 && a.stuck < 5) { // tunggu sampai ada ruang untuk berdiri
      const x = a.from.ax ?? a.x, z = a.from.az ?? a.z
      if (this.agents.some((b) => { const q = b !== a && this.solid(b); return q && Math.hypot(q.x - x, q.z - z) < AVOID })) { a.stuck += dt; return }
      a.stuck = 0
    }
    a.k = Math.min(1, a.k + dt / DOCK); a.speed = 0
    const s = a.from, t = ease(a.phase === 'dock' ? a.k : 1 - a.k)
    const ax = s.ax ?? s.x, az = s.az ?? s.z
    a.x = ax + (s.x - ax) * t; a.z = az + (s.z - az) * t
    if (a.phase === 'dock') a.h = a.h0 + angle(s.h - a.h0) * ease(Math.min(1, a.k * 1.4))
    a.clip = a.phase === 'dock' ? (s.seat ? (a.k > 0.1 ? s.clip : 'idle') : s.clip) : a.k > 0.15 ? 'idle' : s.clip
    if (a.k < 1) return
    if (a.phase === 'dock') { a.phase = 'settled'; a.clip = s.clip; this.onArrive(a.id) } else this.plan(a)
  }

  private walk(a: Agent, dt: number) {
    const p = a.path[0]
    if (!p) {
      const gx = a.target.ax ?? a.target.x, gz = a.target.az ?? a.target.z
      if (Math.hypot(gx - a.x, gz - a.z) > 0.25) { a.stuck += dt; a.clip = 'idle'; if (a.stuck > 0.5) { a.stuck = 0; this.plan(a, false) } return }
      const s = Number.isNaN(a.target.h) ? { ...a.target, h: a.h } : a.target
      a.target = s; a.from = s.seat ? s : { ...s, ax: a.x, az: a.z }; a.phase = 'dock'; a.k = 0; a.h0 = a.h; a.clip = 'idle'
      return
    }
    const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz)
    if (d < 0.02) { a.path.shift(); return }
    const want = Math.atan2(dx, dz), turn = angle(want - a.h)
    a.h = angle(a.h + Math.sign(turn) * Math.min(Math.abs(turn), 7 * dt))
    const v = SPEED * Math.max(0, Math.cos(Math.min(Math.abs(turn), Math.PI / 2)))
    const m = Math.min(d, v * dt)
    let nx = a.x + (dx / d) * m, nz = a.z + (dz / d) * m
    // Tahan langkah bila akan terlalu dekat dengan orang lain, lalu cari jalan memutar.
    const near = (x: number, z: number) => this.agents.find((b) => {
      const q = b !== a && this.solid(b)
      if (!q) return false
      const next = Math.hypot(q.x - x, q.z - z)
      return next < GAP && next < Math.hypot(q.x - a.x, q.z - a.z) - 1e-6
    })
    const b = near(nx, nz)
    if (a.stuck >= 5) a.force = true; else if (a.stuck < 3) a.force = false // terakhir: lewat pelan daripada macet
    if (b && !a.force) {
      // Geser menyusuri sisi orang yang menghalangi; bila tidak bisa, tunggu lalu rencanakan ulang.
      const q = this.solid(b) ?? b, rx = a.x - q.x, rz = a.z - q.z, r = Math.hypot(rx, rz) || 1
      let tx = -rz / r, tz = rx / r
      if (tx * dx + tz * dz < 0) { tx = -tx; tz = -tz }
      const sx = a.x + (tx * 0.9 + (rx / r) * 0.35) * v * dt * 0.8, sz = a.z + (tz * 0.9 + (rz / r) * 0.35) * v * dt * 0.8
      a.stuck += dt
      a.wait += dt
      if (a.wait > 0.3 + 0.12 * IDS.indexOf(a.id)) { this.plan(a); return }
      if (near(sx, sz) || !clear(sx, sz, 0.21)) { a.clip = 'idle'; a.speed = 0; return }
      nx = sx; nz = sz
    }
    if (!clear(nx, nz, 0.2) && clear(a.x, a.z, 0.2)) { this.plan(a); return }
    a.wait = Math.max(0, a.wait - dt); a.stuck = Math.max(0, a.stuck - dt * 0.7)
    a.x = nx; a.z = nz; a.speed = v
    a.clip = v > 0.3 ? 'walk' : a.clip === 'walk' ? 'walk' : 'idle'
  }
}
export const sim = new OfficeSim()
