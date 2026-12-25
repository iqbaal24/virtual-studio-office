import * as THREE from 'three'
import { MEMBER, STATUS, type MemberId, type Status } from '../data/team'
import type { Light, Note } from '../store'
import { HX, HZ, OBSTACLES, ROOM } from '../sim/layout'

type C = CanvasRenderingContext2D
const FONT = '"Hanken Grotesk", system-ui, sans-serif'
const MONO = 'ui-monospace, Menlo, Consolas, monospace'
export function canvas(w: number, h: number): [HTMLCanvasElement, C] {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  return [c, c.getContext('2d')!]
}
export function texture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
const box = (g: C, x: number, y: number, w: number, h: number, color: string, r = 0) => { g.fillStyle = color; g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill() }
const text = (g: C, s: string, x: number, y: number, size: number, color: string, weight = 500, font = FONT) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.fillText(s, x, y) }
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

// ─────────── Layar kerja (512 × 288). `t` dalam detik. ───────────
export const SW = 512, SH = 288
const CODE: [number, string, string][][] = [
  [[0, 'export function', '#c792ea'], [0, ' MemberCard', '#82aaff'], [0, '({ member }) {', '#cdd6e4']],
  [[1, 'const', '#c792ea'], [0, ' status = ', '#cdd6e4'], [0, 'useStatus', '#82aaff'], [0, '(member.id)', '#cdd6e4']],
  [[1, 'const', '#c792ea'], [0, ' [open, setOpen] = ', '#cdd6e4'], [0, 'useState', '#82aaff'], [0, '(false)', '#f78c6c']],
  [],
  [[1, 'return', '#c792ea'], [0, ' (', '#cdd6e4']],
  [[2, '<Card', '#7fdbca'], [0, ' onClick', '#ffcb6b'], [0, '={() => setOpen(!open)}>', '#cdd6e4']],
  [[3, '<Avatar', '#7fdbca'], [0, ' src', '#ffcb6b'], [0, '={member.photo} />', '#cdd6e4']],
  [[3, '<h3>', '#7fdbca'], [0, '{member.name}', '#cdd6e4'], [0, '</h3>', '#7fdbca']],
  [[3, '<StatusBadge', '#7fdbca'], [0, ' value', '#ffcb6b'], [0, '={status} />', '#cdd6e4']],
  [[3, '{open && ', '#cdd6e4'], [0, '<Profile', '#7fdbca'], [0, ' {...member} />}', '#cdd6e4']],
  [[2, '</Card>', '#7fdbca']],
  [[1, ')', '#cdd6e4']],
  [[0, '}', '#cdd6e4']],
]
const CODE_LEN = CODE.map((l) => l.reduce((n, s) => n + s[1].length, 1)).reduce((a, b) => a + b, 0)

const SCREENS: Record<MemberId, (g: C, t: number) => void> = {
  manager(g, t) {
    box(g, 0, 0, SW, SH, '#f4f6fa'); box(g, 0, 0, SW, 34, '#ffffff'); text(g, 'Papan sprint', 16, 23, 15, '#15181e', 700)
    box(g, 400, 9, 96, 16, '#e4e8f0', 8); box(g, 400, 9, 62 + 6 * Math.sin(t / 3), 16, '#1f9d62', 8)
    const cols: [string, string, number[]][] = [['Rencana', '#8b94a3', [54, 40, 48]], ['Dikerjakan', '#2a5bd7', [48, 62]], ['Ditinjau', '#d97a16', [56]], ['Selesai', '#1f9d62', [40, 46, 40, 40]]]
    const mv = (t % 12) / 12, k = Math.min(1, Math.max(0, (mv - 0.45) * 5))
    cols.forEach(([n, c, cards], i) => {
      const x = 12 + i * 124; box(g, x, 44, 116, 236, '#e9edf4', 8); box(g, x + 10, 55, 8, 8, c, 4); text(g, n, x + 24, 63, 12, '#39404d', 600)
      let y = 74; cards.forEach((h, j) => { box(g, x + 8, y, 100, h - 6, '#ffffff', 5); box(g, x + 15, y + 8, 66 - j * 9, 5, '#b9c1ce', 2); box(g, x + 15, y + 18, 44, 5, '#d8dde6', 2); if (h > 44) box(g, x + 15, y + h - 20, 26, 8, c + '55', 4); y += h })
    })
    const e = k * k * (3 - 2 * k), x = 144 + 124 * e, y = 190 - 56 * Math.sin(Math.PI * e) - 58 * e
    g.shadowColor = '#0003'; g.shadowBlur = 8; box(g, x, y, 100, 44, '#ffffff', 5); g.shadowBlur = 0; box(g, x + 7, y + 9, 60, 5, '#7f8aa0', 2); box(g, x + 7, y + 20, 40, 5, '#d8dde6', 2)
    cursor(g, x + 70, y + 28, '#15181e')
  },
  designer(g, t) {
    box(g, 0, 0, SW, SH, '#e6e4e1'); box(g, 0, 0, SW, 26, '#2b2d33'); box(g, 10, 8, 10, 10, '#c9796a', 3); text(g, 'Aplikasi pesan antar / Beranda', 30, 18, 12, '#e9eaee')
    box(g, 0, 26, 92, SH, '#ffffff'); for (let i = 0; i < 9; i++) { box(g, 12 + (i % 3 ? 10 : 0), 42 + i * 22, 8, 8, i === 4 ? '#2a5bd7' : '#c5c9d1', 2); box(g, 26 + (i % 3 ? 10 : 0), 43 + i * 22, 30 + ((i * 17) % 22), 6, '#c5c9d1', 3) }
    const frame = (x: number, hero: string) => {
      box(g, x, 48, 108, 214, '#ffffff', 10); box(g, x + 9, 60, 48, 7, '#22262e', 3); box(g, x + 85, 58, 14, 14, '#e6e4e1', 7); box(g, x + 9, 78, 90, 58, hero, 8)
      for (let i = 0; i < 4; i++) { box(g, x + 9 + (i % 2) * 47, 146 + ((i / 2) | 0) * 46, 43, 40, ['#f7e3d4', '#dce9e0', '#e3e4f5', '#f6e7b9'][i], 6) }
      box(g, x + 9, 242, 90, 12, '#22262e', 6)
    }
    frame(108, '#c9796a'); frame(232, '#2f8f83')
    const w = 90 + 22 * Math.max(0, Math.sin(t * 0.9)), h = 58 + 14 * Math.max(0, Math.sin(t * 0.9))
    box(g, 241, 78, Math.min(w, 99), h, '#2f8f83', 8); g.strokeStyle = '#2a5bd7'; g.lineWidth = 2; g.strokeRect(241, 78, Math.min(w, 99), h)
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { box(g, 238 + a * Math.min(w, 99), 75 + b * h, 6, 6, '#ffffff'); g.strokeRect(238 + a * Math.min(w, 99), 75 + b * h, 6, 6) }
    cursor(g, 241 + Math.min(w, 99), 80 + h, '#2a5bd7')
    box(g, 360, 26, 152, SH, '#ffffff'); text(g, 'Desain', 374, 48, 12, '#22262e', 700); for (let i = 0; i < 4; i++) { box(g, 374, 62 + i * 26, 56, 17, '#f0f1f4', 4); box(g, 438, 62 + i * 26, 56, 17, '#f0f1f4', 4) }
    ;['#c9796a', '#2f8f83', '#f6e7b9', '#22262e', '#2a5bd7'].forEach((c, i) => box(g, 374 + i * 24, 180, 18, 18, c, 9)); box(g, 374, 216, 120, 40, '#f0f1f4', 6)
  },
  frontend(g, t) {
    box(g, 0, 0, SW, SH, '#111722'); box(g, 0, 0, SW, 26, '#1a2231'); box(g, 0, 0, 122, 26, '#111722'); text(g, 'MemberCard.tsx', 14, 17, 11, '#dfe6f1', 500, MONO); text(g, 'status.ts', 140, 17, 11, '#77839a', 500, MONO)
    let n = Math.floor((t * 14) % (CODE_LEN + 60)), y = 48, cx = 40, cy = 48; g.font = `500 12.5px ${MONO}`
    CODE.forEach((line, i) => {
      text(g, String(i + 1).padStart(2), 10, y, 11, '#465067', 500, MONO); let x = 38; g.font = `500 12.5px ${MONO}`
      for (const [ind, s, c] of line) { x += ind * 15; const p = s.slice(0, Math.max(0, n)); n -= s.length; g.fillStyle = c; g.fillText(p, x, y); x += g.measureText(p).width; if (p) { cx = x; cy = y } }
      if (n > 0) { cx = 38; cy = y } n -= 1; y += 17.6
    })
    if (Math.floor(t * 2) % 2) box(g, cx + 1, cy - 11, 7, 14, '#82aaff')
    box(g, 386, 40, 114, 138, '#ffffff', 8); box(g, 398, 52, 34, 34, '#2f8f83', 17); box(g, 440, 56, 46, 7, '#22262e', 3); box(g, 440, 70, 32, 6, '#b8c0cc', 3); box(g, 398, 98, 90, 24, '#e8f6ee', 6); box(g, 406, 106, 8, 8, '#1f9d62', 4); box(g, 420, 107, 44, 6, '#1f9d62', 3); box(g, 398, 130, 90, 6, '#d8dde6', 3); box(g, 398, 142, 66, 6, '#d8dde6', 3)
    box(g, 0, 270, SW, 18, '#2a5bd7'); text(g, 'main   tanpa galat   TypeScript', 12, 283, 10.5, '#ffffff', 500, MONO)
  },
  backend(g, t) {
    box(g, 0, 0, SW, SH, '#14181d'); text(g, 'Database pesanan', 14, 24, 14, '#e8edf2', 700)
    const T = [[14, 42, 'pengguna', ['id', 'nama', 'email']], [150, 42, 'pesanan', ['id', 'pengguna_id', 'total', 'status']], [150, 158, 'produk', ['id', 'nama', 'stok']]] as const
    g.strokeStyle = '#4b9e8f'; g.lineWidth = 2; g.beginPath(); g.moveTo(126, 72); g.bezierCurveTo(140, 72, 138, 90, 150, 90); g.moveTo(206, 142); g.lineTo(206, 158); g.stroke()
    for (const [x, y, n, r] of T) { box(g, x, y, 112, 24 + r.length * 18, '#222930', 6); box(g, x, y, 112, 20, '#2f7a6e', 6); text(g, n, x + 8, y + 14, 11, '#ffffff', 700); r.forEach((s, i) => text(g, s, x + 8, y + 36 + i * 18, 11, '#aeb8c2', 500, MONO)) }
    const L = Math.floor(t * 1.3), R = ['GET /pesanan', 'POST /pesanan', 'GET /produk', 'PATCH /stok', 'GET /pengguna']
    box(g, 280, 42, 220, 134, '#0c0f13', 6)
    for (let i = 0; i < 7; i++) { const k = L + i; text(g, ['200', '201', '200', '200', '304'][k % 5], 290, 62 + i * 17, 11, '#5bd49a', 700, MONO); text(g, R[(k * 3) % 5], 320, 62 + i * 17, 11, '#cdd6e4', 500, MONO); text(g, `${8 + ((k * 37) % 40)} ms`, 452, 62 + i * 17, 11, '#6f7b88', 500, MONO) }
    box(g, 280, 186, 220, 88, '#0c0f13', 6); text(g, 'Permintaan per detik', 290, 203, 11, '#aeb8c2'); g.strokeStyle = '#f0b429'; g.beginPath()
    for (let i = 0; i <= 40; i++) { const u = i / 40 * 8 + t * 0.8, y = 244 - 14 * Math.sin(u) - 7 * Math.sin(u * 2.7); if (i) g.lineTo(290 + i * 5, y); else g.moveTo(290, y) } g.stroke()
    text(g, '> EXPLAIN ANALYZE pesanan', 14, 262, 11, '#5bd49a', 500, MONO)
  },
  creator(g, t) {
    box(g, 0, 0, SW, SH, '#1b1c20'); box(g, 10, 10, 120, 152, '#26282d', 6); text(g, 'Klip', 20, 28, 12, '#d9dbe0', 700); for (let i = 0; i < 6; i++) box(g, 20 + (i % 2) * 50, 38 + ((i / 2) | 0) * 38, 44, 30, ['#e98b6a', '#5f86b8', '#f3c14b', '#4b9e8f', '#c9796a', '#8a7bc8'][i], 4)
    g.save(); g.beginPath(); g.roundRect(140, 10, 270, 152, 6); g.clip()
    const s = g.createLinearGradient(0, 10, 0, 162); s.addColorStop(0, '#f6b48c'); s.addColorStop(1, '#fbe3c0'); g.fillStyle = s; g.fillRect(140, 10, 270, 152)
    g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(330 - 4 * Math.sin(t / 2), 66, 24, 0, 7); g.fill()
    for (let l = 0; l < 3; l++) { g.fillStyle = ['#d98a74', '#a65f66', '#5d3f5c'][l]; g.beginPath(); g.moveTo(140, 162); for (let i = 0; i <= 27; i++) g.lineTo(140 + i * 10, 106 + l * 18 + (12 - l * 2) * Math.sin(i * 0.42 + l * 2 + t * (0.15 + l * 0.2))); g.lineTo(410, 162); g.fill() }
    g.restore(); text(g, 'Buka harimu.', 160, 56, 22, '#ffffff', 700)
    box(g, 420, 10, 82, 152, '#26282d', 6); for (let i = 0; i < 5; i++) { box(g, 430, 30 + i * 25, 62, 4, '#45484f', 2); box(g, 430 + (10 + i * 11) % 50, 26 + i * 25, 12, 12, '#d9dbe0', 6) }
    const tr = [['#5f86b8', [0, 90, 96, 180, 186, 330]], ['#f3c14b', [40, 120, 150, 260]], ['#4b9e8f', [0, 210, 220, 420]]] as const
    box(g, 10, 172, 492, 106, '#26282d', 6); tr.forEach(([c, r], i) => { for (let k = 0; k < r.length; k += 2) box(g, 20 + r[k], 192 + i * 28, r[k + 1] - r[k], 22, c, 4) })
    for (let i = 0; i < 100; i++) box(g, 22 + i * 4.1, 259 - Math.abs(Math.sin(i * 1.7) * 8 * Math.sin(i * 0.23)), 2, 2 + 2 * Math.abs(Math.sin(i * 1.7) * 8 * Math.sin(i * 0.23)), '#1d4f47')
    const p = 20 + ((t * 26) % 440); box(g, p, 176, 2, 98, '#ff5a4a'); box(g, p - 5, 174, 12, 9, '#ff5a4a', 3)
  },
}
function cursor(g: C, x: number, y: number, c: string) { g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 17); g.lineTo(x + 8, y + 11); g.lineTo(x + 15, y + 10); g.closePath(); g.fill(); g.stroke() }

export function drawScreen(g: C, id: MemberId, t: number, status: Status, name: string) {
  g.save(); g.scale(g.canvas.width / SW, g.canvas.height / SH)
  if (status === 'working') SCREENS[id](g, t)
  else {
    box(g, 0, 0, SW, SH, MEMBER[id].color); g.textAlign = 'center'
    text(g, new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }), SW / 2, 142, 68, '#ffffff', 300)
    text(g, `${name} · ${STATUS[status].label}`, SW / 2, 182, 20, '#ffffff', 500)
  }
  g.restore()
}

// ─────────── Layar presentasi ───────────
export const SLIDES = ['Progres sprint', 'Prioritas minggu ini', 'Pembagian tugas']
export function drawSlide(g: C, slide: number, office: string, names: Record<MemberId, string>, team: MemberId[]) {
  const W = 768, H = 432; g.save(); g.scale(g.canvas.width / W, g.canvas.height / H)
  if (slide < 0) { box(g, 0, 0, W, H, '#16233f'); logo(g, W / 2 - 40, 120, 80, '#ffffff', '#ffb35c'); g.textAlign = 'center'; text(g, office, W / 2, 268, 44, '#ffffff', 700); text(g, 'Klik meja untuk memulai rapat', W / 2, 312, 22, '#a9b9d8') }
  else {
    box(g, 0, 0, W, H, '#ffffff'); box(g, 0, 0, 14, H, '#2a5bd7'); text(g, SLIDES[slide], 54, 78, 40, '#15181e', 700)
    if (slide === 0) [['Desain', 0.86, '#c9796a'], ['Frontend', 0.68, '#2f8f83'], ['Backend', 0.74, '#6b5a47'], ['Konten', 0.52, '#f0b429']].forEach(([n, v, c], i) => { const y = 124 + i * 68; text(g, n as string, 54, y + 24, 22, '#39404d'); box(g, 200, y, 440, 34, '#eceff4', 8); box(g, 200, y, 440 * (v as number), 34, c as string, 8); text(g, `${Math.round((v as number) * 100)}%`, 660, y + 25, 22, '#15181e', 700) })
    if (slide === 1) ['Uji tampilan di tablet', 'Percepat halaman pesanan', 'Rilis video peluncuran'].forEach((s, i) => { box(g, 54, 120 + i * 92, 640, 74, '#eef2fc', 12); box(g, 74, 139 + i * 92, 36, 36, '#2a5bd7', 18); g.textAlign = 'center'; text(g, String(i + 1), 92, 164 + i * 92, 20, '#fff', 700); g.textAlign = 'left'; text(g, s, 132, 166 + i * 92, 26, '#15181e', 600) })
    if (slide === 2) (['designer', 'frontend', 'backend', 'creator'] as MemberId[]).filter((id) => team.includes(id)).forEach((id, i) => { const x = 54 + (i % 2) * 326, y = 118 + ((i / 2) | 0) * 144; box(g, x, y, 308, 126, MEMBER[id].color, 12); text(g, names[id], x + 22, y + 44, 28, '#ffffff', 700); text(g, MEMBER[id].tasks[1], x + 22, y + 80, 19, '#ffffffdd') })
  }
  g.restore()
}
export function logo(g: C, x: number, y: number, s: number, a: string, b: string) {
  g.save(); g.translate(x, y); g.scale(s / 32, s / 32)
  g.fillStyle = a; g.fill(new Path2D('M16 2 29 9.2v13.6L16 30 3 22.8V9.2ZM16 6.2 7.6 10.9 16 15.6l8.4-4.7ZM6.4 13.6v7.3L14.3 25.3V18Z')); g.fillStyle = b; g.fill(new Path2D('M17.7 18l7.9-4.4v7.3l-7.9 4.4Z')); g.restore()
}

// ─────────── Whiteboard, papan nama, lantai, langit ───────────
export function drawBoard(g: C, notes: Note[]) {
  const W = 900, H = 520; g.save(); g.scale(g.canvas.width / W, g.canvas.height / H); box(g, 0, 0, W, H, '#fdfdfc')
  const hand = '"Comic Neue", "Segoe Print", "Bradley Hand", cursive'
  text(g, 'Catatan tim', 40, 66, 42, '#1f3f8f', 700, hand); g.strokeStyle = '#d9503f'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 82); g.quadraticCurveTo(140, 74, 252, 84); g.stroke()
  const C5 = ['#ffe27a', '#ffc4b0', '#bfe6d2', '#c9d8ff', '#f3d1f0', '#ffe9b8']
  notes.slice(0, 6).forEach((n, i) => {
    const x = 40 + (i % 3) * 190, y = 116 + ((i / 3) | 0) * 194; g.save(); g.translate(x + 85, y + 85); g.rotate(((i * 37) % 7 - 3) * 0.012); g.shadowColor = '#0003'; g.shadowBlur = 8; g.shadowOffsetY = 4; box(g, -85, -85, 172, 172, C5[i]); g.shadowColor = 'transparent'
    const words = n.text.split(' '); let line = '', y0 = -44; g.font = `600 23px ${hand}`; g.fillStyle = '#2a2d33'
    for (const w of [...words, '\n']) { if (w === '\n' || g.measureText(line + w).width > 142) { g.fillText(line.trim(), -70, y0); if (n.done) g.fillRect(-70, y0 - 8, g.measureText(line.trim()).width, 2.5); y0 += 29; line = '' } if (w !== '\n') line += w + ' ' }
    g.restore()
  })
  g.strokeStyle = '#1f3f8f'; g.lineWidth = 4; const B = (x: number, y: number, s: string, c: string) => { g.strokeStyle = c; g.strokeRect(x, y, 108, 52); g.textAlign = 'center'; text(g, s, x + 54, y + 34, 22, c, 700, hand); g.textAlign = 'left' }
  B(696, 116, 'Ide', '#1f3f8f'); B(696, 226, 'Desain', '#d9503f'); B(696, 336, 'Rilis', '#1f7d5a'); g.strokeStyle = '#555b66'; for (const y of [172, 282]) { g.beginPath(); g.moveTo(750, y); g.lineTo(750, y + 46); g.moveTo(741, y + 36); g.lineTo(750, y + 47); g.lineTo(759, y + 36); g.stroke() }
  g.restore()
}
export function signTexture(office: string) {
  const [c, g] = canvas(1024, 256); logo(g, 20, 48, 160, '#ffffff', '#ffb35c'); let s = 104; do { g.font = `700 ${s}px ${FONT}`; s -= 4 } while (g.measureText(office).width > 800 && s > 30)
  text(g, office, 210, 160, s + 4, '#ffffff', 700); return texture(c)
}
export function floorTexture() {
  const S = 1536, D = 1024, [c, g] = canvas(S, D), r = rng(11), k = S / ROOM.w, pw = 0.2 * k
  for (let j = 0; j * pw < D; j++) for (let x = -r() * 200; x < S;) { const w = (1.1 + r() * 0.9) * k, l = 66 + r() * 9; g.fillStyle = `hsl(${31 + r() * 4} ${34 + r() * 8}% ${l}%)`; g.fillRect(x, j * pw, w - 1, pw - 1); g.globalAlpha = 0.07; g.fillStyle = '#5a3a1c'; for (let n = 0; n < 4; n++) g.fillRect(x + r() * w * 0.5, j * pw + r() * pw, w * r() * 0.5, 1); g.globalAlpha = 1; x += w }
  const t = texture(c); t.anisotropy = 8; return t
}
/** Bayangan kontak halus di bawah perabot, dihitung dari data halangan yang sama dengan pathfinding. */
export function contactTexture() {
  const S = 1024, D = Math.round((S * ROOM.d) / ROOM.w), [c, g] = canvas(S, D), k = S / ROOM.w
  g.shadowColor = '#24180c'; g.shadowBlur = 16; g.shadowOffsetX = S * 2; g.globalAlpha = 0.42; g.fillStyle = '#000'
  for (const o of OBSTACLES) if (o.kind !== 'glass') g.fillRect((o.x0 + HX) * k - S * 2, (o.z0 + HZ) * k, (o.x1 - o.x0) * k, (o.z1 - o.z0) * k)
  g.shadowBlur = 34; g.globalAlpha = 0.5; for (const [x, z, w, h] of [[-20, -20, S + 40, 22], [-20, -20, 22, D + 40], [S - 2, -20, 22, D + 40]]) g.fillRect(x - S * 2, z, w, h)
  return texture(c)
}
export function skyTexture(light: Light) {
  const W = 2048, H = 312, [c, g] = canvas(W, H), r = rng(5), pal = { siang: ['#8fbdf0', '#dcecfb', '#b4c8de', '#8ea9c6'], sore: ['#f08a5d', '#ffd9a0', '#c98a86', '#8d5f76'], malam: ['#0d1430', '#2a3565', '#1c2548', '#121932'] }[light]
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, pal[0]); s.addColorStop(0.8, pal[1]); g.fillStyle = s; g.fillRect(0, 0, W, H)
  if (light !== 'malam') { g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const x = r() * W, y = 30 + r() * 60; g.globalAlpha = 0.6; for (let n = 0; n < 6; n++) { g.beginPath(); g.ellipse(x + n * 26 - 60, y + r() * 12, 34, 13 + r() * 9, 0, 0, 7); g.fill() } } g.globalAlpha = 1 }
  for (let l = 0; l < 2; l++) for (let x = -20; x < W;) {
    const w = 50 + r() * 80, h = (l ? 60 : 110) + r() * (l ? 80 : 100); g.fillStyle = pal[2 + l]; g.fillRect(x, H - h, w, h)
    for (let y = H - h + 12; y < H - 8; y += 17) for (let q = x + 8; q < x + w - 10; q += 14) { const on = r(); if (light === 'malam' ? on > 0.55 : on > 0.35) { g.fillStyle = light === 'malam' ? (on > 0.8 ? '#ffd58a' : '#9fb2e8') : '#ffffff'; g.globalAlpha = light === 'malam' ? 0.75 : 0.22; g.fillRect(q, y, 7, 9); g.globalAlpha = 1 } }
    x += w + (l ? 6 : r() * 30)
  }
  return texture(c)
}

/** Layar gim balap neon orisinal; `play` salah menampilkan layar tunggu. */
export function drawGame(g: C, t: number, play: boolean) {
  const H = 150, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1a1145'); sky.addColorStop(0.7, '#a02c86'); sky.addColorStop(1, '#ff8a5c'); g.fillStyle = sky; g.fillRect(0, 0, SW, H)
  const sun = g.createLinearGradient(0, 60, 0, 150); sun.addColorStop(0, '#ffe37a'); sun.addColorStop(1, '#ff4fa0'); g.fillStyle = sun; g.beginPath(); g.arc(256, 128, 58, 0, 7); g.fill()
  g.fillStyle = '#3a1c66'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 16; i++) g.lineTo(i * 32, H - 14 - 30 * Math.abs(Math.sin(i * 1.9 + 0.6))); g.lineTo(SW, H); g.fill()
  const bend = 60 * Math.sin(t * 0.5), v = t * 9
  for (let y = H; y < SH; y += 3) {
    const d = (y - H + 3) / (SH - H), z = 1 / d, cx = 256 + bend * (1 - d) * (1 - d), w = 14 + 250 * d, on = Math.floor(z * 2.2 + v) % 2 === 0
    box(g, 0, y, SW, 3, on ? '#1c1450' : '#241a62'); box(g, cx - w * 1.08, y, w * 2.16, 3, on ? '#ff4fa0' : '#ffffff'); box(g, cx - w, y, w * 2, 3, '#2a2740'); if (on) box(g, cx - w * 0.02, y, w * 0.04 + 1, 3, '#ffe37a')
  }
  const car = (x: number, y: number, s: number, c: string) => { box(g, x - 34 * s, y - 16 * s, 68 * s, 20 * s, c, 6 * s); box(g, x - 23 * s, y - 31 * s, 46 * s, 19 * s, '#161226', 7 * s); box(g, x - 31 * s, y - 10 * s, 14 * s, 6 * s, '#ff3b3b', 2 * s); box(g, x + 17 * s, y - 10 * s, 14 * s, 6 * s, '#ff3b3b', 2 * s); box(g, x - 32 * s, y + 2 * s, 14 * s, 9 * s, '#0c0a16', 3 * s); box(g, x + 18 * s, y + 2 * s, 14 * s, 9 * s, '#0c0a16', 3 * s) }
  for (let i = 0; i < 2; i++) { const d = 0.12 + 0.5 * (((t * 0.16 + i * 0.5) % 1) ** 2), y = H + d * (SH - H); car(256 + bend * (1 - d) * (1 - d) + (i ? 1 : -1) * 120 * d, y, 0.15 + d * 0.95, i ? '#f0b429' : '#4ff0b0') }
  car(256 + 46 * Math.sin(t * 1.3), 262, 1.25, '#35d6ff')
  if (play) { box(g, 12, 12, 96, 30, '#0b0820cc', 6); text(g, 'Posisi 1 / 6', 21, 32, 14, '#fff', 700); box(g, 400, 236, 100, 40, '#0b0820cc', 6); text(g, `${Math.round(214 + 16 * Math.sin(t * 1.7))} km/j`, 412, 262, 17, '#fff', 700) }
  else { g.fillStyle = '#0b0820b0'; g.fillRect(0, 0, SW, SH); g.textAlign = 'center'; text(g, 'NEON LINTAS', 256, 138, 50, '#ffffff', 700); text(g, 'Tekan tombol apa saja', 256, 178, 20, '#ff9ccb', 600); g.textAlign = 'left' }
}
export function neonTexture() {
  const [c, g] = canvas(1024, 256); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 150px ${FONT}`; g.lineJoin = 'round'
  for (const [b, w, s] of [[46, 12, '#ff4fa0'], [18, 8, '#ff4fa0'], [0, 5, '#ffe3f0']] as const) { g.shadowColor = '#ff2f8f'; g.shadowBlur = b; g.strokeStyle = s; g.lineWidth = w; g.strokeText('GAMING', 512, 132) }
  return texture(c)
}
