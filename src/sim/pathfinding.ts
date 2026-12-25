import { HX, HZ, OBSTACLES, ROOM } from './layout'

export interface Pt { x: number; z: number }
export interface Circle extends Pt { r: number }
export const CELL = 0.1
export const BODY = 0.25
const NX = Math.round(ROOM.w / CELL)
const NZ = Math.round(ROOM.d / CELL)
const cx = (i: number) => -HX + (i + 0.5) * CELL
const cz = (j: number) => -HZ + (j + 0.5) * CELL
const ix = (x: number) => Math.min(NX - 1, Math.max(0, Math.floor((x + HX) / CELL)))
const iz = (z: number) => Math.min(NZ - 1, Math.max(0, Math.floor((z + HZ) / CELL)))

/** Benar bila titik berada di luar semua perabot dan dinding dengan jarak aman `pad`. */
export function clear(x: number, z: number, pad = BODY) {
  if (Math.abs(x) > HX - pad || Math.abs(z) > HZ - pad) return false
  for (const o of OBSTACLES) {
    const dx = Math.max(o.x0 - x, 0, x - o.x1)
    const dz = Math.max(o.z0 - z, 0, z - o.z1)
    if (dx * dx + dz * dz < pad * pad) return false
  }
  return true
}
const GRID = new Uint8Array(NX * NZ)
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) GRID[j * NX + i] = clear(cx(i), cz(j)) ? 0 : 1

const hits = (x: number, z: number, cs: Circle[]) => cs.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < c.r * c.r)

export function nearestFree(p: Pt, avoid: Circle[] = []): Pt | null {
  let best: Pt | null = null
  let bd = Infinity
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    if (GRID[j * NX + i]) continue
    const x = cx(i), z = cz(j), d = (x - p.x) ** 2 + (z - p.z) ** 2
    if (d < bd && !hits(x, z, avoid)) { bd = d; best = { x, z } }
  }
  return best
}

function sight(a: Pt, b: Pt, avoid: Circle[]) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.05)
  for (let k = 1; k < n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n
    if (!clear(x, z) || hits(x, z, avoid)) return false
  }
  return true
}

/** A* pada grid 10 cm, lalu jalurnya diluruskan sejauh garis pandang memungkinkan. */
export function findPath(from: Pt, to: Pt, avoid: Circle[] = []): Pt[] | null {
  const start = clear(from.x, from.z) ? from : nearestFree(from)
  const goal = clear(to.x, to.z) ? to : nearestFree(to)
  if (!start || !goal) return null
  // Lingkaran orang lain dikecilkan bila menutupi titik awal atau tujuan.
  avoid = avoid.map((c) => ({ ...c, r: Math.min(c.r, Math.max(0.05, Math.hypot(c.x - from.x, c.z - from.z) - 0.02), Math.max(0.05, Math.hypot(c.x - goal.x, c.z - goal.z) - 0.02)) }))
  const S = iz(start.z) * NX + ix(start.x), G = iz(goal.z) * NX + ix(goal.x), gi = G % NX, gj = (G / NX) | 0
  const g = new Float32Array(NX * NZ).fill(Infinity), prev = new Int32Array(NX * NZ).fill(-1), done = new Uint8Array(NX * NZ)
  const heap: [number, number][] = []
  const push = (f: number, n: number) => {
    let i = heap.push([f, n]) - 1
    while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p }
  }
  const pop = () => {
    const top = heap[0], last = heap.pop()!
    if (heap.length) {
      heap[0] = last
      for (let i = 0; ;) { let m = i; const l = 2 * i + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m }
    }
    return top[1]
  }
  const h = (n: number) => { const a = Math.abs((n % NX) - gi), b = Math.abs(((n / NX) | 0) - gj); return Math.max(a, b) + 0.4142 * Math.min(a, b) }
  g[S] = 0; push(h(S), S)
  while (heap.length) {
    const n = pop()
    if (done[n]) continue
    done[n] = 1
    if (n === G) break
    const i = n % NX, j = (n / NX) | 0
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue
      const a = i + di, b = j + dj
      if (a < 0 || b < 0 || a >= NX || b >= NZ) continue
      const m = b * NX + a
      if (done[m] || (GRID[m] && m !== G) || hits(cx(a), cz(b), avoid)) continue
      if (di && dj && (GRID[j * NX + a] || GRID[b * NX + i])) continue
      const c = g[n] + (di && dj ? 1.4142 : 1)
      if (c < g[m]) { g[m] = c; prev[m] = n; push(c + h(m), m) }
    }
  }
  if (!done[G]) return null
  const raw: Pt[] = [goal]
  for (let n = prev[G]; n >= 0 && n !== S; n = prev[n]) raw.push({ x: cx(n % NX), z: cz((n / NX) | 0) })
  raw.push(start); raw.reverse()
  const out: Pt[] = []
  for (let i = 0; i < raw.length - 1;) {
    let k = raw.length - 1
    while (k > i + 1 && !sight(raw[i], raw[k], avoid)) k--
    out.push(raw[k]); i = k
  }
  return out
}
