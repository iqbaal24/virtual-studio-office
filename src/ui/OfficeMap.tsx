import { useEffect, useRef } from 'react'
import { MEMBER, STATUS, type MemberId } from '../data/team'
import { HX, HZ, OBSTACLES, ZONES } from '../sim/layout'
import { sim } from '../sim/sim'
import { useOffice, type Shot } from '../store'

const TINT: Record<string, string> = { workspace: '#c9d8f5', meeting: '#d9cdf0', creative: '#f7d3c6', lounge: '#f3e2c0', coffee: '#e3e0da', collab: '#cfe5d6', gaming: '#4a4f66' }
const FURN: Record<string, string> = { desk: '#b98a56', table: '#b98a56', sofa: '#4469b6', chair: '#7b8596', plant: '#4c8f5c', planter: '#4c8f5c', shelf: '#a97b4b', glass: '#5c6675', backdrop: '#e77c5f', rig: '#ff7db8', neon: '#ff4fa0' }

/** Denah langsung: posisi titik mengikuti simulasi. Juga menjadi tampilan cadangan bila WebGL tidak tersedia. */
export function OfficeMap({ big = false }: { big?: boolean }) {
  const dots = useRef<Partial<Record<MemberId, SVGGElement | null>>>({}), team = useOffice((s) => s.team), status = useOffice((s) => s.status), names = useOffice((s) => s.names), steer = useOffice((s) => s.steer), sel = useOffice((s) => s.selected)
  const { cam, select, walkTo } = useOffice.getState()
  useEffect(() => {
    let r = 0
    const f = () => { sim.agents.forEach((a) => dots.current[a.id]?.setAttribute('transform', `translate(${a.x} ${a.z})`)); r = requestAnimationFrame(f) }
    f(); return () => cancelAnimationFrame(r)
  }, [])
  return (
    <svg viewBox={`${-HX - 0.3} ${-HZ - 0.3} ${2 * HX + 0.6} ${2 * HZ + 0.6}`} className={`block w-full ${big ? 'max-h-full' : 'rounded-lg'}`} role="img" aria-label="Denah kantor dan posisi anggota tim"
      onClick={(e) => { if (!steer || !sel) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse()); walkTo(sel, { x: p.x, z: p.y }) }}>
      <rect x={-HX - 0.15} y={-HZ - 0.15} width={2 * HX + 0.3} height={2 * HZ + 0.3} rx="0.2" fill="#faf8f4" stroke="#39404d" strokeWidth="0.18" />
      {ZONES.map((z) => <rect key={z.id} x={z.x - z.w / 2} y={z.z - z.d / 2} width={z.w} height={z.d} rx="0.2" fill={TINT[z.id]} className={steer ? '' : 'cursor-pointer hover:brightness-95'} onClick={() => { if (!steer) cam({ kind: 'shot', shot: z.id as Shot }) }} />)}
      <g pointerEvents="none">{OBSTACLES.map((o, i) => <rect key={i} x={o.x0} y={o.z0} width={o.x1 - o.x0} height={o.z1 - o.z0} rx="0.08" fill={FURN[o.kind] ?? '#8d949e'} opacity="0.75" />)}</g>
      {team.map((id) => (
        <g key={id} ref={(e) => { dots.current[id] = e }} className="cursor-pointer" onClick={(e) => { if (!steer) { e.stopPropagation(); select(id) } }}>
          <circle r="0.62" fill={MEMBER[id].color} stroke={sel === id ? '#2f63ff' : '#fff'} strokeWidth={sel === id ? 0.2 : 0.12} /><circle cx="0.46" cy="-0.46" r="0.22" fill={STATUS[status[id]].color} stroke="#fff" strokeWidth="0.08" />
          <text textAnchor="middle" y="0.25" fontSize="0.72" fontWeight="700" fill="#fff">{names[id].slice(0, 1).toUpperCase()}</text>
        </g>
      ))}
    </svg>
  )
}
