import * as THREE from 'three'
import { Kit } from './kit'
import { DESKS, HX, HZ, MEETING, PLANTS, ROOM, SOFA_A, SOFA_B, TABLE, COLLAB_TABLE, GAMING, GAMING_WALL, BOARD_X, L, R, type Spot } from '../sim/layout'
import type { MemberId } from '../data/team'

export const C = { oak: '#d7ae7c', oakDark: '#a97b4b', white: '#f5f4f1', wall: '#f0eeea', dark: '#2a2d33', steel: '#8d949e', cobalt: '#2f52b5', coral: '#e77c5f', sand: '#d9d0c3', leaf: '#3f7f52', leaf2: '#5a9a62', pot: '#e8e3da', amber: '#f0b429' }

export function officeChair(k: Kit, seat: string) {
  k.box(0.46, 0.08, 0.44, [0, 0.44, 0.0], seat, { r: 0.035 }).box(0.42, 0.46, 0.06, [0, 0.78, -0.245], seat, { r: 0.028, rot: [-0.1, 0, 0] })
  k.box(0.05, 0.26, 0.03, [0, 0.54, -0.262], C.dark, { r: 0.01 }).cyl(0.026, 0.026, 0.32, [0, 0.25, 0], C.steel, { f: 'metal' })
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; k.box(0.24, 0.028, 0.04, [Math.cos(a) * 0.13, 0.085, Math.sin(a) * 0.13], C.dark, { r: 0.012, rot: [0, -a, 0] }); k.ball(0.03, [Math.cos(a) * 0.24, 0.032, Math.sin(a) * 0.24], '#1b1d21') }
}
const mug = (k: Kit, x: number, y: number, z: number, c: string) => k.cyl(0.036, 0.032, 0.085, [x, y + 0.043, z], c, { f: 'gloss' }).cyl(0.029, 0.029, 0.004, [x, y + 0.083, z], '#4a2e1c')
export const SCREEN = { w: 0.74, h: 0.416, y: 1.13, z: 0.885 }
export const LAPTOP = { w: 0.37, h: 0.225, y: 0.865, z: 0.605, tilt: 0.24 }

/** Workstation dibangun relatif terhadap posisi duduk: orang di (0, 0) menghadap +z. */
export function workstation(k: Kit, id: MemberId) {
  const w = id === 'manager' ? 1.7 : 1.6, z = 0.705
  k.box(w, 0.038, 0.8, [0, 0.728, z], id === 'manager' ? C.oakDark : C.oak, { r: 0.014 })
  for (const s of [-1, 1]) k.box(0.045, 0.71, 0.05, [s * (w / 2 - 0.09), 0.355, z - 0.3], C.white, { r: 0.012 }).box(0.045, 0.71, 0.05, [s * (w / 2 - 0.09), 0.355, z + 0.3], C.white, { r: 0.012 }).box(0.045, 0.04, 0.6, [s * (w / 2 - 0.09), 0.68, z], C.white)
  k.box(0.36, 0.5, 0.5, [w / 2 - 0.32, 0.31, z + 0.06], C.white, { r: 0.015 }); for (const y of [0.18, 0.34, 0.5]) k.box(0.1, 0.012, 0.012, [w / 2 - 0.32, y, z - 0.198], C.steel, { f: 'metal' })
  if (id === 'manager') {
    k.box(1.5, 0.42, 0.025, [0, 0.45, z + 0.33], C.oakDark, { r: 0.01 })
    k.box(0.38, 0.016, 0.25, [0, 0.756, 0.465], '#c9ccd1', { r: 0.007, f: 'metal' }).box(0.38, 0.24, 0.012, [0, 0.868, 0.615], '#c9ccd1', { r: 0.006, rot: [0.24, 0, 0], f: 'metal' }).box(0.33, 0.004, 0.1, [0, 0.766, 0.5], '#2f3238')
    k.box(0.24, 0.016, 0.32, [-0.5, 0.757, 0.55], '#ffffff', { rot: [0, 0.12, 0] }).box(0.21, 0.018, 0.29, [0.48, 0.757, 0.55], C.cobalt, { r: 0.006, rot: [0, -0.15, 0] })
    k.cyl(0.075, 0.09, 0.018, [0.64, 0.756, 0.86], C.dark, { f: 'gloss' }).cyl(0.009, 0.009, 0.36, [0.64, 0.93, 0.86], C.amber, { f: 'metal' }).cyl(0.045, 0.1, 0.11, [0.64, 1.13, 0.86], C.amber, { f: 'gloss' })
    k.box(0.36, 0.09, 0.03, [0, 0.795, 1.02], C.oak, { r: 0.008 }); mug(k, -0.28, 0.747, 0.74, '#ffffff')
    return
  }
  const S = SCREEN
  k.box(S.w + 0.03, S.h + 0.035, 0.03, [0, S.y, S.z + 0.018], '#1b1d21', { r: 0.012 }).box(0.3, 0.2, 0.035, [0, S.y, S.z + 0.045], '#24272c', { r: 0.02 }).box(0.055, 0.32, 0.03, [0, 0.9, S.z + 0.06], C.steel, { f: 'metal' }).box(0.26, 0.014, 0.18, [0, 0.754, S.z + 0.03], C.steel, { r: 0.006, f: 'metal' })
  k.box(1.5, 0.3, 0.02, [0, 0.9, 1.095], C.sand, { r: 0.008 })
  if (id === 'designer') {
    k.box(0.36, 0.014, 0.25, [-0.17, 0.755, 0.46], '#26292f', { r: 0.007, rot: [0, 0.06, 0] }).box(0.3, 0.004, 0.19, [-0.17, 0.763, 0.46], '#3a3f48').box(0.24, 0.018, 0.11, [0.2, 0.757, 0.43], C.white, { r: 0.006 })
    ;['#c9796a', '#f3c14b', '#2f8f83', '#5f86b8', '#efe3d6'].forEach((c, i) => k.box(0.05, 0.004, 0.15, [0.52 + i * 0.022, 0.75 + i * 0.004, 0.6], c, { rot: [0, 0.35 - i * 0.18, 0] }))
    k.cyl(0.042, 0.04, 0.1, [-0.56, 0.797, 0.72], C.coral, { f: 'gloss' }); for (let i = 0; i < 4; i++) k.cyl(0.004, 0.004, 0.15, [-0.56 + (i - 1.5) * 0.016, 0.87, 0.72], ['#2a5bd7', '#f0b429', '#1f9d62', '#d9503f'][i], { rot: [0.1 * (i - 1), 0, 0.12 * (i - 1.5)] })
  } else {
    k.box(0.42, 0.02, 0.13, [-0.01, 0.757, 0.44], id === 'backend' ? '#2b2e34' : C.white, { r: 0.007 }).box(0.39, 0.008, 0.1, [-0.01, 0.769, 0.44], id === 'backend' ? '#4a4f58' : '#dfe2e6', { r: 0.003 })
    k.box(0.24, 0.004, 0.2, [-0.36, 0.749, 0.45], '#3a3f48').box(0.06, 0.03, 0.1, [id === 'creator' ? -0.21 : -0.35, 0.764, 0.43], C.white, { r: 0.014, f: 'gloss' })
  }
  if (id === 'frontend') { mug(k, 0.45, 0.747, 0.55, C.amber); k.cyl(0.05, 0.04, 0.08, [-0.6, 0.787, 0.85], C.white).ball(0.07, [-0.6, 0.87, 0.85], C.leaf2, [1, 0.8, 1]); k.box(0.16, 0.03, 0.22, [0.58, 0.762, 0.82], '#7f8fd0', { r: 0.004 }).box(0.15, 0.03, 0.21, [0.58, 0.792, 0.82], C.coral, { r: 0.004, rot: [0, 0.2, 0] }) }
  if (id === 'backend') { k.box(0.2, 0.32, 0.4, [-0.6, 0.907, 0.86], '#23262c', { r: 0.015 }); for (let i = 0; i < 4; i++) k.box(0.14, 0.01, 0.006, [-0.6, 0.82 + i * 0.055, 0.658], i % 2 ? '#5bd49a' : '#58a6ff', { f: 'glow' }); mug(k, 0.42, 0.747, 0.52, '#3b4a5c') }
  if (id === 'creator') { k.box(0.13, 0.09, 0.08, [0.5, 0.793, 0.6], '#23262c', { r: 0.015 }).cyl(0.034, 0.036, 0.07, [0.5, 0.79, 0.53], '#14161a', { rot: [Math.PI / 2, 0, 0], f: 'gloss' }); for (const s of [-1, 1]) k.box(0.13, 0.22, 0.14, [s * 0.56, 0.857, 0.93], '#2b2e34', { r: 0.012 }).cyl(0.04, 0.04, 0.01, [s * 0.56, 0.85, 0.855], C.amber, { rot: [Math.PI / 2, 0, 0] }); mug(k, 0.32, 0.747, 0.62, '#d9503f') }
}
export const CHAIR: Record<MemberId, string> = { manager: '#33373f', designer: '#c98f80', frontend: '#4b6fa8', backend: '#5b6470', creator: '#d6a53a' }

export function plant(k: Kit, x: number, z: number, h: number, seed: number) {
  k.cyl(0.17, 0.13, 0.32, [x, 0.16, z], seed % 2 ? C.pot : '#c98f6d').cyl(0.15, 0.15, 0.02, [x, 0.315, z], '#4a3828')
  const n = 11
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, up = 0.35 + (i / n) * 0.65, L = h * (0.42 + 0.2 * ((i * 7) % 3) / 2), tilt = 1.15 - up * 0.95, y = 0.32 + (h - 0.45) * up * 0.45
    leaf(k, x, y, z, a, tilt, L, i % 3 ? C.leaf : C.leaf2)
  }
}
function leaf(k: Kit, x: number, y: number, z: number, a: number, tilt: number, L: number, c: string) {
  // helai daun: elips tipis yang melengkung ke bawah di ujungnya
  const g = new THREE.SphereGeometry(0.5, 10, 8).scale(L * 0.34, L, 0.018), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L + 0.5; p.setZ(i, p.getZ(i) + t * t * L * 0.38 - Math.abs(p.getX(i)) * 0.25); p.setY(i, p.getY(i) + L * 0.5 - t * t * L * 0.1) }
  g.computeVertexNormals(); g.applyMatrix4(new THREE.Matrix4().makeRotationX(tilt)).applyMatrix4(new THREE.Matrix4().makeRotationY(a)); k.add(g, c, [x, y, z])
}

export function buildStatic() {
  const k = new Kit()
  // pelat lantai
  k.box(ROOM.w + 0.4, 0.3, ROOM.d + 0.4, [0, -0.16, 0], '#cfc8bd', { r: 0.03 })
  // karpet
  const rug = (x: number, z: number, w: number, d: number, c: string, c2: string) => k.box(w, 0.014, d, [x, 0.007, z], c, { r: 0.006 }).box(w - 0.24, 0.016, d - 0.24, [x, 0.0085, z], c2, { r: 0.006 })
  rug(-8.4, -3.45, 4.3, 3.9, '#8895a8', '#97a4b6'); rug(-8.35, 2.75, 3.6, 3.5, '#e2d6c4', '#eee5d6'); rug(-0.8, -3.9, 3.3, 2.1, '#5a6b91', '#6a7ba1')
  rug(COLLAB_TABLE.x, COLLAB_TABLE.z, 3.9, 2.5, '#cdd6cd', '#dae1d8')
  for (const s of MEETING) k.at(s.x, 0, s.z, s.h, () => meetingChair(k))
  // meja kolaborasi (tinggi)
  { const t = COLLAB_TABLE; k.box(t.w, 0.05, t.d, [t.x, 1.0, t.z], C.oak, { r: 0.02 }); for (const s of [-1, 1]) k.box(0.07, 0.98, 0.55, [t.x + s * 0.72, 0.49, t.z], C.white, { r: 0.015 }); k.box(1.4, 0.05, 0.05, [t.x, 0.2, t.z], C.steel, { f: 'metal' })
    k.box(0.32, 0.014, 0.23, [t.x - 0.3, 1.032, t.z], '#c9ccd1', { r: 0.006, f: 'metal' }).box(0.32, 0.21, 0.012, [t.x - 0.3, 1.14, t.z - 0.13], '#c9ccd1', { r: 0.006, rot: [-0.25, 0, 0], f: 'metal' }); mug(k, t.x + 0.25, 1.025, t.z - 0.15, C.coral); mug(k, t.x + 0.6, 1.025, t.z + 0.18, C.white); k.box(0.21, 0.012, 0.29, [t.x + 0.2, 1.031, t.z + 0.14], '#fff', { rot: [0, 0.4, 0] }).box(0.09, 0.012, 0.09, [t.x + 0.45, 1.031, t.z - 0.1], '#ffe27a', { rot: [0, 0.2, 0] }) }
  k.at(R, 0, 0, 0, () => {
  // rak buku
  k.at(8.78, 0, -3.4, -Math.PI / 2, () => {
    const W = 2.5, H = 2.15; k.box(W, 0.04, 0.34, [0, H, 0], C.oak).box(W, 0.04, 0.34, [0, 0.06, 0], C.oak).box(W, H, 0.02, [0, H / 2, -0.165], '#e6d2b4'); for (const x of [-W / 2, -W / 6, W / 6, W / 2]) k.box(0.035, H, 0.34, [x, H / 2, 0], C.oak); for (const y of [0.58, 1.1, 1.62]) k.box(W, 0.03, 0.34, [0, y, 0], C.oak)
    const P = ['#2f52b5', '#e77c5f', '#f3c14b', '#4b9e8f', '#f5f4f1', '#6b5a47', '#c9796a', '#3b4a5c']; let q = 3
    for (const y of [0.08, 0.6, 1.12, 1.64]) for (let c = 0; c < 3; c++) {
      const x0 = -W / 2 + c * (W / 3) + 0.04; q = (q * 31 + 7) % 97
      if (q % 5 === 0) { k.cyl(0.08, 0.06, 0.14, [x0 + 0.2, y + 0.07, 0.02], C.pot).ball(0.13, [x0 + 0.2, y + 0.22, 0.02], C.leaf2, [1, 0.75, 1]); k.box(0.22, 0.26, 0.02, [x0 + 0.55, y + 0.14, -0.05], C.cobalt, { rot: [-0.12, 0, 0] }); continue }
      let x = x0; const end = x0 + 0.42 + (q % 4) * 0.08; let i = q; while (x < end) { const w = 0.03 + ((i * 13) % 5) * 0.007, h = 0.27 + ((i * 7) % 6) * 0.02; k.box(w - 0.003, h, 0.22, [x + w / 2, y + h / 2, 0.02], P[(i * 5) % 8]); x += w; i++ }
      if (q % 3 === 1) k.ball(0.07, [end + 0.12, y + 0.07, 0.04], C.amber, [1, 1, 1], 'gloss')
    }
  })
  // creative studio: latar, tripod, softbox
  k.at(8.8, 0, 0.7, -Math.PI / 2, () => {
    const g = new THREE.PlaneGeometry(2.4, 3.6, 1, 24), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const u = p.getY(i) + 1.8, R = 0.5, fl = 0.85; let y, z; if (u < fl) { y = 0; z = fl + R - u } else if (u < fl + R * 1.5708) { const a = (u - fl) / R; y = R - R * Math.cos(a); z = R - R * Math.sin(a) } else { y = R + (u - fl - R * 1.5708); z = 0 } p.setXYZ(i, p.getX(i), y + 0.02, z - 0.02) }
    g.computeVertexNormals(); k.add(g, '#f0957a'); k.cyl(0.05, 0.05, 2.7, [0, 2.16, -0.03], '#f0957a', { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) k.box(0.04, 2.2, 0.04, [s * 1.3, 1.1, -0.03], C.dark)
  })
  const legs = (x: number, z: number, h: number, r: number) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, t = Math.atan2(r, h); k.add(new THREE.CylinderGeometry(0.012, 0.012, Math.hypot(r, h), 8).rotateZ(t).rotateY(-a), C.dark, [x + (Math.cos(a) * r) / 2, h / 2, z + (Math.sin(a) * r) / 2]) } }
  legs(6.75, 0.7, 1.25, 0.32); k.box(0.2, 0.14, 0.12, [6.74, 1.36, 0.7], '#1f2126', { r: 0.02 }).cyl(0.045, 0.05, 0.15, [6.9, 1.36, 0.7], '#101215', { rot: [0, 0, Math.PI / 2], f: 'gloss' }).box(0.05, 0.05, 0.06, [6.72, 1.455, 0.7], '#1f2126', { r: 0.01 })
  for (const z of [-0.95, 2.35]) { legs(7.35, z, 1.5, 0.24); const h = Math.atan2(8.2 - 7.35, 0.7 - z); k.at(7.35, 1.75, z, h, () => { k.box(0.62, 0.82, 0.06, [0, 0, 0.1], '#fff6e2', { r: 0.02, f: 'glow' }).box(0.66, 0.86, 0.05, [0, 0, 0.06], C.dark, { r: 0.02 }).box(0.3, 0.36, 0.14, [0, 0, -0.03], C.dark, { r: 0.05 }) }) }
  // pojok kopi
  k.box(0.62, 0.92, 2.2, [8.62, 0.46, 4.6], C.white, { r: 0.015 }).box(0.68, 0.045, 2.26, [8.6, 0.94, 4.6], C.oak, { r: 0.012 }); for (const z of [3.87, 4.6, 5.33]) k.box(0.012, 0.8, 0.012, [8.305, 0.48, z - 0.3], C.steel, { f: 'metal' })
  k.box(0.36, 0.42, 0.34, [8.66, 1.17, 4.1], '#c8412f', { r: 0.03, f: 'gloss' }).box(0.14, 0.05, 0.22, [8.43, 1.22, 4.1], C.steel, { f: 'metal' }).box(0.2, 0.03, 0.26, [8.44, 0.98, 4.1], C.steel, { f: 'metal' }); for (let i = 0; i < 4; i++) mug(k, 8.5 + (i % 2) * 0.12, 0.963, 4.55 + ((i / 2) | 0) * 0.13, ['#ffffff', C.coral, C.cobalt, C.amber][i])
  k.cyl(0.13, 0.1, 0.08, [8.6, 1.0, 5.2], C.oakDark); for (const [x, z, c] of [[8.55, 5.16, '#e0503c'], [8.65, 5.2, '#f0b429'], [8.58, 5.26, '#7fa845']] as const) k.ball(0.05, [x, 1.05, z], c)
  })
  k.at(L, 0, 0, 0, () => {
  // meja kopi lounge
  k.cyl(0.46, 0.46, 0.035, [-6.1, 0.38, 3.0], C.oak, { n: 40 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.cyl(0.018, 0.013, 0.37, [-6.1 + Math.cos(a) * 0.3, 0.185, 3 + Math.sin(a) * 0.3], C.oakDark) } mug(k, -6.0, 0.398, 3.18, C.white); k.box(0.24, 0.02, 0.32, [-6.22, 0.41, 2.95], C.coral, { rot: [0, 0.5, 0] }).box(0.22, 0.02, 0.3, [-6.22, 0.43, 2.95], '#fff', { rot: [0, 0.2, 0] })
  // pembatas tanaman lounge
  k.box(0.4, 0.45, 2.36, [-3.6, 0.225, 4.0], C.oak, { r: 0.012 }); for (let i = 0; i < 11; i++) { const z = 2.98 + i * 0.205; for (let j = 0; j < 4; j++) leaf(k, -3.6 + ((i * j) % 3 - 1) * 0.05, 0.43, z, i * 1.9 + j * 1.57, 0.35 + (j % 2) * 0.35, 0.42 + ((i * 3 + j) % 4) * 0.06, (i + j) % 3 ? C.leaf : C.leaf2) }
  // lampu lantai lounge
  k.cyl(0.14, 0.15, 0.025, [-8.5, 0.013, 1.45], C.dark).cyl(0.013, 0.013, 1.5, [-8.5, 0.76, 1.45], C.dark, { f: 'metal' }).cyl(0.13, 0.2, 0.25, [-8.5, 1.58, 1.45], '#ffe9c4', { f: 'glow', open: true })
  // kusen kaca ruang meeting
  for (const [x, z, w, h] of [[-4, -4.2, 3.6, Math.PI / 2], [-7.45, -0.85, 3.1, 0]] as const) k.at(x, 0, z, h, () => { k.box(w, 0.06, 0.07, [0, 0.03, 0], C.dark).box(w, 0.06, 0.07, [0, 2.2, 0], C.dark); for (const u of [-0.5, 0, 0.5]) k.box(0.05, 2.2, 0.06, [u * (w - 0.05), 1.1, 0], C.dark) })
  })
  PLANTS.forEach(([x, z, h], i) => plant(k, x, z, h, i))
  return k.build()
}
function meetingChair(k: Kit) {
  k.box(0.46, 0.07, 0.44, [0, 0.445, 0], C.cobalt, { r: 0.03 }).box(0.44, 0.4, 0.05, [0, 0.76, -0.235], C.cobalt, { r: 0.024, rot: [-0.12, 0, 0] })
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(0.013, 0.011, 0.42, [x * 0.19, 0.21, z * 0.18], C.dark, { rot: [z * 0.08, 0, -x * 0.08] })
}
export function buildDesk(id: MemberId, s: Spot = DESKS[id]) { const k = new Kit(); k.at(s.x, 0, s.z, s.h, () => { workstation(k, id); officeChair(k, CHAIR[id]) }); return k.build() }
export function buildTable() {
  const k = new Kit(), t = TABLE; k.box(t.w, 0.045, t.d, [t.x, 0.73, t.z], C.oak, { r: 0.02 }); for (const s of [-1, 1]) k.box(0.08, 0.7, 0.7, [t.x + s * 0.95, 0.35, t.z], C.white, { r: 0.02 }); k.box(1.9, 0.06, 0.08, [t.x, 0.6, t.z], C.white)
  k.cyl(0.06, 0.045, 0.1, [t.x + 0.15, 0.8, t.z], C.pot).ball(0.1, [t.x + 0.15, 0.9, t.z], C.leaf2, [1, 0.7, 1]); for (const [x, z] of [[-0.62, -0.36], [0.66, -0.36], [-0.62, 0.36], [0.66, 0.36]]) k.box(0.21, 0.012, 0.29, [t.x + x, 0.758, t.z + z], '#ffffff', { rot: [0, x * z, 0] }); mug(k, t.x - 0.3, 0.752, t.z - 0.25, C.coral); mug(k, t.x + 0.38, 0.752, t.z + 0.28, C.white)
  return k.build()
}
export function buildSofas() {
  const k = new Kit(), c = '#36589f', c2 = '#4469b6'
  const sofa = (x: number, z: number, h: number, L: number, n: number) => k.at(x, 0, z, h, () => {
    k.box(L, 0.2, 0.9, [0, 0.21, 0], c, { r: 0.05 }).box(L, 0.62, 0.2, [0, 0.46, -0.36], c, { r: 0.08 }); for (const s of [-1, 1]) k.box(0.17, 0.46, 0.9, [s * (L / 2 - 0.085), 0.36, 0], c, { r: 0.07 })
    const w = (L - 0.36) / n; for (let i = 0; i < n; i++) { const u = -L / 2 + 0.18 + w * (i + 0.5); k.box(w - 0.015, 0.14, 0.64, [u, 0.36, 0.1], c2, { r: 0.05 }) }
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.02, 0.015, 0.12, [a * (L / 2 - 0.12), 0.06, b * 0.36], C.oakDark)
  })
  sofa(SOFA_A.x, SOFA_A.z, Math.PI / 2, SOFA_A.len, 3); sofa(SOFA_B.x, SOFA_B.z, 0, SOFA_B.len, 2)
  k.box(0.34, 0.34, 0.12, [-10.42, 0.62, 2.03], C.amber, { r: 0.05, rot: [0.2, Math.PI / 2 - 0.2, 0.2] }).box(0.32, 0.32, 0.12, [-7.12, 0.6, -0.02], C.coral, { r: 0.05, rot: [-0.25, -0.2, 0.3] })
  return k.build()
}
export function buildBoard() { const k = new Kit(); k.at(BOARD_X, 0, 0, 0, () => { k.box(1.96, 1.14, 0.035, [0.0, 1.36, -5.17], C.steel, { r: 0.012, f: 'metal' }); for (const s of [-1, 1]) k.box(0.045, 1.9, 0.045, [0.0 + s * 0.98, 0.98, -5.17], C.dark).box(0.05, 0.04, 0.5, [0.0 + s * 0.98, 0.05, -5.15], C.dark); k.box(1.3, 0.025, 0.09, [0.0, 0.8, -5.11], C.steel, { f: 'metal' }); ['#d9503f', '#2a5bd7', '#1f9d62'].forEach((c, i) => k.box(0.11, 0.018, 0.018, [-0.3 + i * 0.16, 0.82, -5.1], c))}); return k.build() }

export const WINDOWS: [number, number][] = [[-10.5, -6.3], [-5.6, -2.4], [-1.6, 1.6], [2.2, 6.0], [6.6, 10.5]]
/** Dinding luar; tiap sisi terpisah agar dapat disembunyikan ketika kamera berada di belakangnya. */
export function buildWalls() {
  const H = ROOM.h, T = 0.16, back = new Kit(), left = new Kit(), right = new Kit(), front = new Kit(), y0 = 0.38, y1 = 2.55
  const zb = -HZ - T / 2; back.box(ROOM.w + 2 * T, y0, T, [0, y0 / 2, zb], C.wall).box(ROOM.w + 2 * T, H - y1, T, [0, (H + y1) / 2, zb], C.wall)
  let x = -HX - T; for (const [a, b] of [...WINDOWS, [HX + T, 0] as [number, number]]) { back.box(a - x, y1 - y0, T, [(a + x) / 2, (y0 + y1) / 2, zb], C.wall); x = b }
  for (const [a, b] of WINDOWS) { const w = b - a, m = (a + b) / 2; back.box(w, 0.05, 0.1, [m, y0 + 0.025, zb], C.dark).box(w, 0.05, 0.1, [m, y1 - 0.025, zb], C.dark).box(w + 0.1, 0.03, 0.24, [m, y0, zb + 0.1], C.white, { r: 0.008 }); for (let i = 0; i <= 3; i++) back.box(0.045, y1 - y0, 0.1, [a + 0.022 + ((w - 0.045) * i) / 3, (y0 + y1) / 2, zb], C.dark) }
  back.cyl(0.24, 0.24, 0.035, [-2, 2.12, -HZ + 0.03], C.dark, { rot: [Math.PI / 2, 0, 0], n: 40 }).cyl(0.215, 0.215, 0.01, [-2, 2.12, -HZ + 0.05], '#ffffff', { rot: [Math.PI / 2, 0, 0], n: 40 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; back.box(0.012, i % 3 ? 0.022 : 0.042, 0.004, [-2 + Math.sin(a) * 0.18, 2.12 + Math.cos(a) * 0.18, -HZ + 0.057], C.dark, { rot: [0, 0, -a] }) }
  const xl = -HX - T / 2; left.box(T, H, HZ - 0.85, [xl, H / 2, (-HZ - 0.85) / 2], C.wall).box(T, H, HZ + 0.85, [xl, H / 2, (HZ - 0.85) / 2], '#2c4a8e')
  left.box(0.05, 1.42, 2.46, [-HX + 0.03, 1.55, -3.5], '#1b1d21', { r: 0.015 })
  const xr = HX + T / 2; right.box(T, H, ROOM.d, [xr, H / 2, 0], C.wall)
  right.box(0.03, 0.9, 0.7, [HX - 0.02, 1.7, 3.0], C.white).box(0.032, 0.76, 0.56, [HX - 0.024, 1.7, 3.0], C.cobalt).box(0.3, 0.035, 1.9, [HX - 0.16, 1.75, 4.6], C.oak); for (let i = 0; i < 6; i++) mug(right, HX - 0.17, 1.767, 3.85 + i * 0.16, ['#fff', C.amber, '#fff', C.coral, '#fff', C.cobalt][i])
  const zf = HZ + T / 2, d0 = 1.6, d1 = 3.0; front.box(HX + T + d0, H, T, [(-HX - T + d0) / 2, H / 2, zf], C.wall).box(HX + T - d1, H, T, [(HX + T + d1) / 2, H / 2, zf], C.wall).box(d1 - d0, H - 2.2, T, [(d0 + d1) / 2, (H + 2.2) / 2, zf], C.wall).box(d1 - d0 - 0.08, 2.16, 0.06, [(d0 + d1) / 2, 1.08, zf], C.oakDark).cyl(0.014, 0.014, 0.3, [d1 - 0.18, 1.05, zf - 0.07], C.steel, { f: 'metal' })
  return { back: back.build(), left: left.build(), right: right.build(), front: front.build() }
}
/** Lampu gantung; kabelnya naik setinggi dinding karena ruangan dibuat tanpa atap. */
export const PENDANTS: [number, number, number][] = [[-8.95, 2.5, -3.5], [-7.75, 2.5, -3.5], [-0.95, 2.5, 4.1], [0.15, 2.5, 4.1]]
export function buildPendants() { const k = new Kit(); for (const [x, y, z] of PENDANTS) k.cyl(0.006, 0.006, ROOM.h - y, [x, (ROOM.h + y) / 2, z], C.dark, { n: 6 }).cyl(0.05, 0.19, 0.17, [x, y, z], '#25407f', { f: 'gloss', open: true }).cyl(0.045, 0.045, 0.02, [x, y + 0.085, z], '#25407f').ball(0.055, [x, y - 0.04, z], '#fff1d0', [1, 1, 1], 'glow'); return k.build() }

/** Gaming station: lima rig, kursi balap, dan dinding neon. Seperti workstation, tiap rig dibangun dari posisi duduk. */
export const RIG = { w: 0.8, h: 0.45, y: 1.13, z: 0.9 }
export function buildGaming() {
  const k = new Kit(), pink = '#ff4fa0', cyan = '#35d6ff', ink = '#1c1f27', ink2 = '#2a2e39', W = GAMING_WALL
  k.box(4.5, 0.014, 5.7, [5.55, 0.007, 2.35], '#2b2f3d', { r: 0.006 }).box(4.26, 0.016, 5.46, [5.55, 0.0085, 2.35], '#363b4d', { r: 0.006 })
  k.box(W.w, W.h, 0.12, [W.x, W.h / 2, W.z], '#232738', { r: 0.02 })
  for (let i = 0; i < 2; i++) k.box(W.w - 0.3, 0.025, 0.02, [W.x, i ? W.h - 0.09 : 0.09, W.z + 0.065], i ? pink : cyan, { r: 0.008, f: 'glow' })
  GAMING.forEach((s, i) => k.at(s.x, 0, s.z, s.h, () => {
    const a = i % 2 ? cyan : pink, b = i % 2 ? pink : cyan, z = 0.705
    k.box(1.28, 0.04, 0.8, [0, 0.728, z], ink, { r: 0.014 }).box(1.2, 0.012, 0.012, [0, 0.702, z - 0.39], a, { f: 'glow' }); for (const u of [-1, 1]) k.box(0.06, 0.71, 0.6, [u * 0.58, 0.355, z], ink2, { r: 0.015 })
    k.box(RIG.w + 0.03, RIG.h + 0.035, 0.03, [0, RIG.y, RIG.z + 0.018], '#0e1015', { r: 0.012 }).box(0.34, 0.012, 0.012, [0, RIG.y, RIG.z + 0.04], a, { f: 'glow' }).box(0.05, 0.3, 0.03, [0, 0.9, RIG.z + 0.05], ink2).box(0.3, 0.014, 0.18, [0, 0.755, RIG.z + 0.02], ink2, { r: 0.006 })
    k.box(1.0, 0.004, 0.3, [-0.06, 0.75, 0.47], '#11131a').box(0.36, 0.022, 0.13, [0.1, 0.762, 0.44], '#15171e', { r: 0.007 }); for (let q = 0; q < 4; q++) k.box(0.32, 0.007, 0.018, [0.1, 0.776, 0.395 + q * 0.03], ['#ff4fa0', '#a06bff', '#35d6ff', '#4ff0b0'][q], { f: 'glow' })
    k.box(0.06, 0.03, 0.1, [-0.21, 0.767, 0.43], '#f4f4f6', { r: 0.014, f: 'gloss' }).box(0.012, 0.004, 0.06, [-0.21, 0.783, 0.44], b, { f: 'glow' })
    k.box(0.2, 0.4, 0.42, [0.5, 0.95, 0.84], '#14161d', { r: 0.015 }); for (const y of [0.86, 1.04]) k.add(new THREE.TorusGeometry(0.06, 0.009, 8, 28), y < 1 ? a : b, [0.5, y, 0.625], undefined, 'glow')
    // kursi balap
    k.box(0.48, 0.1, 0.46, [0, 0.43, 0], ink, { r: 0.04 }).box(0.4, 0.74, 0.08, [0, 0.84, -0.26], ink, { r: 0.035, rot: [-0.12, 0, 0] }).box(0.24, 0.1, 0.05, [0, 1.11, -0.245], a, { r: 0.022, rot: [-0.12, 0, 0] })
    for (const u of [-1, 1]) k.box(0.06, 0.5, 0.12, [u * 0.21, 0.76, -0.225], a, { r: 0.025, rot: [-0.12, 0, 0] }).box(0.07, 0.07, 0.42, [u * 0.225, 0.465, 0], a, { r: 0.028 })
    k.cyl(0.028, 0.028, 0.32, [0, 0.24, 0], C.steel, { f: 'metal' }); for (let q = 0; q < 5; q++) { const t = (q / 5) * Math.PI * 2 + 0.3; k.box(0.26, 0.03, 0.045, [Math.cos(t) * 0.14, 0.085, Math.sin(t) * 0.14], ink2, { r: 0.012, rot: [0, -t, 0] }).ball(0.03, [Math.cos(t) * 0.26, 0.032, Math.sin(t) * 0.26], '#0e1015') }
  }))
  return k.build()
}
