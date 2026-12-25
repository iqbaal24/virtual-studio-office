import type { Clip, MemberId, Place } from '../data/team'

/** Semua ukuran dalam meter. Lantai berpusat di (0, 0); +z mengarah ke kamera awal. */
export const ROOM = { w: 22, d: 12, h: 2.9 }
export const HX = ROOM.w / 2
export const HZ = ROOM.d / 2

export interface Spot { x: number; z: number; h: number; clip: Clip; seat?: boolean; ax?: number; az?: number }
export interface Rect { x0: number; x1: number; z0: number; z1: number; kind: string }

const rect = (x: number, z: number, w: number, d: number, kind = 'furniture'): Rect => ({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, kind })
const face = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z)

const P = Math.PI
/** Pergeseran sisi kiri/tengah dan sisi kanan; ruang di antaranya dipakai gaming station. */
export const L = -2
export const R = 2
const move = (d: number) => (s: Spot): Spot => ({ ...s, x: s.x + d, ...(s.ax === undefined ? {} : { ax: s.ax + d }) })
/** Posisi duduk tiap workstation; meja dibangun relatif terhadap titik ini. */
const DESKS0: Record<MemberId, Spot> = {
  manager: { x: 1.2, z: -4.3, h: 0, clip: 'manage', seat: true, ax: 0.52, az: -4.3 },
  frontend: { x: -2.35, z: 0.3, h: P / 2, clip: 'type', seat: true, ax: -2.35, az: 0.98 },
  backend: { x: -0.14, z: 0.3, h: -P / 2, clip: 'database', seat: true, ax: -0.14, az: 0.98 },
  designer: { x: 2.5, z: 0.3, h: P / 2, clip: 'design', seat: true, ax: 2.5, az: 0.98 },
  creator: { x: 4.71, z: 0.3, h: -P / 2, clip: 'edit', seat: true, ax: 4.71, az: 0.98 },
}
export const DESKS = Object.fromEntries(Object.entries(DESKS0).map(([k, s]) => [k, move(L)(s)])) as Record<MemberId, Spot>
export const TABLE = { x: -8.35, z: -3.5, w: 2.7, d: 1.1 }
export const PRESENTER: Spot = { x: -10.15, z: -5.05, h: face(-10.15, -5.05, -8.0, -3.5), clip: 'present' }
export const MEETING: Spot[] = ([
  { x: -5.7, z: -4.5, h: 0, clip: 'listen', seat: true, ax: -5.04, az: -4.62 },
  { x: -7.0, z: -4.5, h: 0, clip: 'listen', seat: true, ax: -7.66, az: -4.62 },
  { x: -5.7, z: -2.5, h: P, clip: 'listen', seat: true, ax: -5.04, az: -2.38 },
  { x: -7.0, z: -2.5, h: P, clip: 'listen', seat: true, ax: -7.66, az: -2.38 },
] as Spot[]).map(move(L))
export const SOFA_A = { x: -10.3, z: 3.2, len: 2.5 }
export const SOFA_B = { x: -7.9, z: 0.15, len: 1.9 }
export const LOUNGE: Spot[] = ([
  { x: -8.2, z: 2.4, h: P / 2, clip: 'relax', seat: true, ax: -7.42, az: 2.4 },
  { x: -8.2, z: 4.0, h: P / 2, clip: 'relax', seat: true, ax: -7.42, az: 4.0 },
  { x: -5.5, z: 0.25, h: 0, clip: 'relax', seat: true, ax: -5.5, az: 1.03 },
  { x: -8.2, z: 3.2, h: P / 2, clip: 'relax', seat: true, ax: -7.42, az: 3.2 },
  { x: -6.3, z: 0.25, h: 0, clip: 'relax', seat: true, ax: -6.3, az: 1.03 },
] as Spot[]).map(move(L))
export const COFFEE: Spot[] = ([
  { x: 7.8, z: 3.6, h: -0.6, clip: 'drink' }, { x: 7.7, z: 4.6, h: -P / 2 + 0.3, clip: 'drink' }, { x: 6.6, z: 5.45, h: 2.4, clip: 'drink' },
  { x: 6.55, z: 4.3, h: 1.3, clip: 'drink' }, { x: 7.75, z: 5.55, h: -2.2, clip: 'drink' },
] as Spot[]).map(move(R))
export const COLLAB_TABLE = { x: -0.4, z: 4.1, w: 1.9, d: 0.8 }
export const COLLAB: Spot[] = [[-1.1, 3.25], [0.3, 3.25], [-1.85, 4.1], [1.05, 4.1], [-0.4, 5.0]].map(([x, z]) => ({ x, z, h: face(x, z, -0.4, 4.1), clip: 'idle' as Clip }))
export const CREATIVE: Spot[] = ([
  { x: 7.95, z: 0.7, h: -P / 2, clip: 'present' }, { x: 6.6, z: -1.0, h: P / 2 - 0.6, clip: 'idle' }, { x: 6.6, z: 2.3, h: P / 2 + 0.6, clip: 'idle' },
  { x: 5.9, z: -1.75, h: P / 2 - 0.8, clip: 'idle' }, { x: 5.95, z: 3.05, h: P / 2 + 0.8, clip: 'idle' },
] as Spot[]).map(move(R))
/** Lima rig: tiga di depan dinding neon, dua di baris belakangnya. Pemain menghadap -z. */
export const GAMING: Spot[] = [[5.55, 1.0], [4.2, 1.0], [6.9, 1.0], [4.875, 4.2], [6.225, 4.2]].map(([x, z]) => ({ x, z, h: P, clip: 'game' as Clip, seat: true, ax: x + 0.675, az: z + 0.04 }))
export const GAMING_WALL = { x: 5.55, z: -0.35, w: 4.1, h: 1.75 }
export const BOARD_X = 3.4
export const SPOTS: Record<Exclude<Place, 'desk' | 'free'>, Spot[]> = { meeting: MEETING, lounge: LOUNGE, coffee: COFFEE, collab: COLLAB, creative: CREATIVE, gaming: GAMING }

const deskRect = (s: Spot): Rect => rect(s.x + Math.sin(s.h) * 0.705, s.z + Math.cos(s.h) * 0.705, s.h === 0 ? 1.7 : 0.8, s.h === 0 ? 0.8 : 1.6, 'desk')
export const PLANTS: [number, number, number][] = [[-10.45, 5.45, 1.25], [-6.5, -5.5, 1.1], [1.0, -5.45, 1.25], [10.4, -5.45, 1.2], [-5.3, -5.5, 0.9], [10.45, 3.0, 0.95], [-2.9, -2.0, 0.9], [7.5, 5.55, 1.0], [6.6, -5.5, 1.1], [3.1, -0.35, 1.0]]
export const OBSTACLES: Rect[] = [
  ...Object.values(DESKS).flatMap((s) => [deskRect(s), rect(s.x, s.z, 0.52, 0.52, 'chair')]),
  rect(TABLE.x, TABLE.z, TABLE.w, TABLE.d, 'table'),
  ...MEETING.map((s) => rect(s.x, s.z, 0.5, 0.5, 'chair')),
  rect(SOFA_A.x, SOFA_A.z, 0.95, SOFA_A.len, 'sofa'), rect(SOFA_B.x, SOFA_B.z, SOFA_B.len, 0.95, 'sofa'),
  rect(-8.1, 3.0, 0.95, 0.95, 'table'),
  rect(COLLAB_TABLE.x, COLLAB_TABLE.z, COLLAB_TABLE.w, COLLAB_TABLE.d, 'table'),
  rect(10.6, 4.6, 0.66, 2.2, 'counter'),
  rect(10.78, -3.4, 0.36, 2.5, 'shelf'),
  rect(BOARD_X, -5.15, 2.1, 0.5, 'whiteboard'),
  rect(8.75, 0.7, 0.55, 0.55, 'tripod'), rect(9.35, -0.95, 0.45, 0.45, 'softbox'), rect(9.35, 2.35, 0.45, 0.45, 'softbox'),
  rect(10.8, 0.7, 0.3, 2.7, 'backdrop'),
  rect(-5.6, 4.0, 0.42, 2.4, 'planter'),
  rect(-6, -4.2, 0.1, 3.6, 'glass'), rect(-9.45, -0.85, 3.1, 0.1, 'glass'),
  ...GAMING.flatMap((s) => [rect(s.x, s.z - 0.705, 1.3, 0.8, 'rig'), rect(s.x, s.z, 0.52, 0.52, 'chair')]),
  rect(GAMING_WALL.x, GAMING_WALL.z, GAMING_WALL.w, 0.14, 'neon'),
  ...PLANTS.map(([x, z]) => rect(x, z, 0.44, 0.44, 'plant')),
]
export const ZONES: { id: string; label: string; x: number; z: number; w: number; d: number }[] = [
  { id: 'workspace', label: 'Main workspace', x: -0.8, z: -1.6, w: 9.6, d: 6.6 },
  { id: 'meeting', label: 'Meeting room', x: -8.5, z: -3.4, w: 5, d: 5.1 },
  { id: 'creative', label: 'Creative studio', x: 9.4, z: 0.7, w: 3.0, d: 4.2 },
  { id: 'lounge', label: 'Lounge', x: -8.4, z: 2.6, w: 5.1, d: 6.6 },
  { id: 'coffee', label: 'Pojok kopi', x: 9.4, z: 4.6, w: 3.3, d: 2.6 },
  { id: 'gaming', label: 'Gaming station', x: 5.55, z: 2.2, w: 4.3, d: 5.6 },
  { id: 'collab', label: 'Meja kolaborasi', x: -0.9, z: 4.0, w: 5.4, d: 3.4 },
]
