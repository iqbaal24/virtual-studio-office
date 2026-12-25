import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { MEMBER, STATUS, type MemberId } from '../data/team'
import { sim } from '../sim/sim'
import { useOffice } from '../store'

const LABEL: Partial<Record<MemberId, HTMLElement | null>> = {}
let hintEl: HTMLElement | null = null

/** Label nama dan petunjuk objek: elemen DOM biasa di atas kanvas, posisinya diatur oleh LabelLayout. */
export function Labels() {
  const { names, status, selected, hovered, steer, settings, hint, dialog, discord, team } = useOffice()
  return (
    <div className="@container pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {team.map((id) => {
        const on = selected === id, show = settings.labels || on || hovered === id
        return (
          <button key={id} ref={(e) => { LABEL[id] = e }} data-label={id} onClick={() => useOffice.getState().select(id)} aria-label={`Lihat profil ${names[id]}`} style={{ left: 0, top: 0, transform: 'translate(-999px,0)' }}
            className={`absolute flex flex-col items-center whitespace-nowrap rounded-lg px-2 py-1 leading-tight shadow-md shadow-black/15 ${show ? '' : 'invisible'} ${discord[id]?.online === 'offline' && !on ? 'opacity-60' : ''} ${steer ? '' : 'pointer-events-auto'} ${on ? 'z-10 bg-[#2a4fc0] text-white' : 'bg-white/95 text-[#141a26]'}`}>
            <span className="flex items-center gap-1.5 text-[13px] font-semibold"><i className="size-2 rounded-full ring-1 ring-white/70" style={{ background: STATUS[status[id]].color }} />{names[id]}</span>
            <span className={`text-[11px] ${on ? 'text-white/85' : 'text-[#566073] @max-[900px]:hidden'}`}>{MEMBER[id].role}</span>
          </button>
        )
      })}
      {hint && !dialog && <div ref={(e) => { hintEl = e }} style={{ left: 0, top: 0, transform: 'translate(-999px,0)' }} className="absolute z-20 whitespace-nowrap rounded-lg bg-[#141a26] px-2.5 py-1.5 text-[13px] font-medium text-white shadow-lg">{hint.text}</div>}
    </div>
  )
}

/** Memproyeksikan posisi kepala ke layar dan menggeser label ke atas bila bertumpuk. */
export function LabelLayout() {
  const v = useMemo(() => new THREE.Vector3(), []), off = useRef<Partial<Record<MemberId, number>>>({}), lift = useRef<Partial<Record<MemberId, number>>>({})
  useFrame(({ camera, size }, dt) => {
    const put = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height, front: v.z < 1 } }
    const done: { x: number; y: number; w: number; h: number }[] = []
    const items = useOffice.getState().team.flatMap((id) => {
      const el = LABEL[id]; if (!el) return []
      const a = sim.get(id), goal = a.from.seat && a.phase !== 'walk' && a.phase !== 'undock' ? 1.5 : 1.84, now = lift.current[id] ?? goal
      lift.current[id] = now + (goal - now) * Math.min(1, dt * 7)
      return [{ el, id, ...put(a.x, lift.current[id]!, a.z), w: el.offsetWidth, h: el.offsetHeight }]
    }).sort((a, b) => b.y - a.y)
    for (const i of items) {
      let y = i.y - i.h / 2 - 4; const y0 = y
      for (let n = 0; n < 6; n++) { const hit = done.find((d) => Math.abs(d.x - i.x) < (d.w + i.w) / 2 + 3 && Math.abs(d.y - y) < (d.h + i.h) / 2 + 2); if (!hit) break; y = hit.y - (hit.h + i.h) / 2 - 3 }
      done.push({ x: i.x, y, w: i.w, h: i.h })
      const now = off.current[i.id] ?? 0, next = now + (y - y0 - now) * Math.min(1, dt * 9); off.current[i.id] = next
      i.el.style.transform = i.front ? `translate(${(i.x - i.w / 2).toFixed(1)}px, ${(y0 + next - i.h / 2).toFixed(1)}px)` : 'translate(-999px,0)'
    }
    const h = useOffice.getState().hint
    if (h && hintEl) { const p = put(...h.at); hintEl.style.transform = `translate(${(p.x - hintEl.offsetWidth / 2).toFixed(1)}px, ${(p.y - 34).toFixed(1)}px)` }
  })
  return null
}
