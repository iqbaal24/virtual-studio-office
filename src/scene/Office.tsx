import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { IDS, type MemberId } from '../data/team'
import { BOARD_X, DESKS, GAMING, GAMING_WALL, HX, HZ, ROOM } from '../sim/layout'
import { sim } from '../sim/sim'
import { useOffice } from '../store'
import type { Finish } from './kit'
import { buildBoard, buildDesk, buildGaming, buildPendants, buildSofas, buildStatic, buildTable, buildWalls, LAPTOP, RIG, SCREEN } from './furniture'
import { canvas, contactTexture, drawBoard, drawGame, drawScreen, drawSlide, floorTexture, neonTexture, signTexture, skyTexture, texture } from './textures'

type Built = { finish: Finish; geometry: THREE.BufferGeometry }[]
const material = (f: Finish) => f === 'glow' ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide })
  : new THREE.MeshStandardMaterial({ vertexColors: true, side: f === 'matte' ? THREE.FrontSide : THREE.DoubleSide, roughness: { matte: 0.86, gloss: 0.35, metal: 0.38 }[f], metalness: f === 'metal' ? 0.55 : 0 })
const SHARED = Object.fromEntries((['matte', 'gloss', 'metal', 'glow'] as Finish[]).map((f) => [f, material(f)])) as unknown as Record<Finish, THREE.Material>

const Model = ({ parts, mats = SHARED }: { parts: Built; mats?: Record<Finish, THREE.Material> }) => (
  <>{parts.map((p) => <mesh key={p.finish} geometry={p.geometry} material={mats[p.finish]} castShadow={p.finish !== 'glow'} receiveShadow={p.finish !== 'glow'} />)}</>
)

/** Perabot yang bisa diklik: menyala halus saat disorot dan menampilkan petunjuk singkat. */
function Clickable({ parts, hint, at, onUse, children }: { parts: Built; hint: string; at: [number, number, number]; onUse: () => void; children?: ReactNode }) {
  const [hover, setHover] = useState(false)
  const steer = useOffice((s) => s.steer)
  const mats = useMemo(() => Object.fromEntries((Object.keys(SHARED) as Finish[]).map((f) => [f, SHARED[f].clone()])) as Record<Finish, THREE.Material>, [])
  useEffect(() => {
    for (const m of Object.values(mats)) if (m instanceof THREE.MeshStandardMaterial) { m.emissive.set('#3f6bff'); m.emissiveIntensity = hover ? 0.2 : 0 }
    if (!hover) return
    document.body.style.cursor = 'pointer'; useOffice.setState({ hint: { text: hint, at } })
    return () => { document.body.style.cursor = ''; useOffice.setState({ hint: null }) }
  }, [hover, mats, hint])
  const ev = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { if (!steer) { e.stopPropagation(); setHover(true) } }, onPointerOut: () => setHover(false),
    onClick: (e: ThreeEvent<MouseEvent>) => { if (steer || e.delta > 6) return; e.stopPropagation(); onUse() },
  }
  return (
    <group {...ev}>
      <Model parts={parts} mats={mats} />{children}
    </group>
  )
}

function Workstation({ id }: { id: MemberId }) {
  const parts = useMemo(() => buildDesk(id), [id]), s = DESKS[id], name = useOffice((x) => x.names[id]), here = useOffice((x) => x.team.includes(id))
  const [g, tex] = useMemo(() => { const [c, g] = canvas(512, 288); return [g, texture(c)] as const }, [])
  const last = useRef(-1)
  useFrame(({ clock }) => {
    if (!here) return
    const slot = Math.floor(clock.elapsedTime * 3 + IDS.indexOf(id) / 5)
    if (slot === last.current) return
    last.current = slot; const st = useOffice.getState(); drawScreen(g, id, performance.now() / 1000, st.status[id], st.names[id]); tex.needsUpdate = true
  })
  const lap = id === 'manager'
  if (!here) return <Model parts={parts} /> // meja kosong: layar mati
  return (
    <Clickable parts={parts} hint={`Lihat layar ${name}`} at={[s.x + Math.sin(s.h) * 0.8, 1.55, s.z + Math.cos(s.h) * 0.8]} onUse={() => useOffice.setState({ dialog: { kind: 'screen', id } })}>
      <group position={[s.x, 0, s.z]} rotation-y={s.h}>
        <mesh position={lap ? [0, LAPTOP.y, LAPTOP.z] : [0, SCREEN.y, SCREEN.z]} rotation={lap ? [LAPTOP.tilt, Math.PI, 0, 'XYZ'] : [0, Math.PI, 0]}>
          <planeGeometry args={lap ? [LAPTOP.w - 0.02, LAPTOP.h - 0.01] : [SCREEN.w, SCREEN.h]} /><meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
    </Clickable>
  )
}

function GamingStation() {
  const parts = useMemo(buildGaming, []), neon = useMemo(neonTexture, []), who = useOffice((s) => s.selected && s.names[s.selected])
  const [play, idle] = useMemo(() => [true, false].map((p) => { const [c, g] = canvas(512, 288); drawGame(g, 3, p); return { g, t: texture(c) } }), [])
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]), last = useRef(0)
  useFrame(({ clock }) => {
    let any = false
    GAMING.forEach((s, i) => { const on = sim.agents.some((a) => a.target === s && a.phase === 'settled'), m = mats.current[i]; any ||= on; if (m) m.map = on ? play.t : idle.t })
    if (any && clock.elapsedTime - last.current > 1 / 15) { last.current = clock.elapsedTime; drawGame(play.g, clock.elapsedTime, true); play.t.needsUpdate = true }
  })
  return (
    <Clickable parts={parts} hint={who ? `Ajak ${who} main game` : 'Main game bersama'} at={[GAMING_WALL.x, 1.95, 0.4]} onUse={useOffice.getState().play}>
      {GAMING.map((s, i) => <mesh key={i} position={[s.x, RIG.y, s.z - RIG.z]}><planeGeometry args={[RIG.w, RIG.h]} /><meshBasicMaterial ref={(m) => { mats.current[i] = m }} map={idle.t} toneMapped={false} /></mesh>)}
      <mesh position={[GAMING_WALL.x, 1.5, GAMING_WALL.z + 0.075]}><planeGeometry args={[1.5, 0.375]} /><meshBasicMaterial map={neon} transparent toneMapped={false} depthWrite={false} /></mesh>
    </Clickable>
  )
}
function Presentation() {
  const m = useOffice((s) => s.meeting), office = useOffice((s) => s.settings.office), names = useOffice((s) => s.names), team = useOffice((s) => s.team)
  const [g, tex] = useMemo(() => { const [c, g] = canvas(1024, 576); return [g, texture(c)] as const }, [])
  useEffect(() => { drawSlide(g, m ? m.slide : -1, office, names, team); tex.needsUpdate = true }, [m, office, names, team, g, tex])
  return <mesh position={[-HX + 0.062, 1.55, -3.5]} rotation-y={Math.PI / 2}><planeGeometry args={[2.36, 1.33]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
}
function Whiteboard() {
  const parts = useMemo(buildBoard, []), notes = useOffice((s) => s.notes)
  const [g, tex] = useMemo(() => { const [c, g] = canvas(900, 520); return [g, texture(c)] as const }, [])
  useEffect(() => { drawBoard(g, notes); tex.needsUpdate = true }, [notes, g, tex])
  return (
    <Clickable parts={parts} hint="Buka catatan tim" at={[BOARD_X, 2.15, -5.1]} onUse={() => useOffice.setState({ dialog: { kind: 'board' } })}>
      <mesh position={[BOARD_X, 1.36, -5.149]} receiveShadow><planeGeometry args={[1.9, 1.08]} /><meshStandardMaterial map={tex} roughness={0.5} /></mesh>
    </Clickable>
  )
}

function Walls() {
  const w = useMemo(buildWalls, []), light = useOffice((s) => s.settings.light), office = useOffice((s) => s.settings.office)
  const back = useRef<THREE.Group>(null!), left = useRef<THREE.Group>(null!), right = useRef<THREE.Group>(null!), front = useRef<THREE.Group>(null!)
  const sky = useMemo(() => skyTexture(light), [light]), sign = useMemo(() => signTexture(office), [office])
  useEffect(() => () => sky.dispose(), [sky]); useEffect(() => () => sign.dispose(), [sign])
  const hh = useRef<THREE.Mesh>(null!), mm = useRef<THREE.Mesh>(null!)
  useFrame(({ camera: { position: p } }) => {
    // potongan diorama: dinding di sisi kamera disembunyikan
    back.current.visible = p.z > -HZ; left.current.visible = p.x > -HX; right.current.visible = p.x < HX; front.current.visible = p.z < HZ
    const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60
    mm.current.rotation.z = (-m / 60) * Math.PI * 2; hh.current.rotation.z = (-((d.getHours() % 12) + m / 60) / 12) * Math.PI * 2
  })
  const hand = (L: number, W: number) => { const g = new THREE.BoxGeometry(W, L, 0.006); g.translate(0, L / 2 - 0.02, 0); return g }
  const [gh, gm] = useMemo(() => [hand(0.12, 0.016), hand(0.175, 0.01)], [])
  return (
    <>
      <group ref={back}>
        <Model parts={w.back} />
        <mesh position={[0, 1.42, -HZ - 0.4]}><planeGeometry args={[22.3, 2.75]} /><meshBasicMaterial map={sky} toneMapped={false} /></mesh>
        <mesh position={[0, 1.46, -HZ - 0.08]}><planeGeometry args={[21.1, 2.2]} /><meshStandardMaterial color="#bcd6ef" transparent opacity={0.1} roughness={0.05} depthWrite={false} /></mesh>
        <mesh ref={hh} geometry={gh} position={[-2, 2.12, -HZ + 0.064]}><meshBasicMaterial color="#22262e" /></mesh>
        <mesh ref={mm} geometry={gm} position={[-2, 2.12, -HZ + 0.07]}><meshBasicMaterial color="#22262e" /></mesh>
      </group>
      <group ref={left}>
        <Model parts={w.left} /><Presentation />
        <mesh position={[-HX + 0.012, 1.95, 3.2]} rotation-y={Math.PI / 2}><planeGeometry args={[4, 1]} /><meshBasicMaterial map={sign} transparent toneMapped={false} /></mesh>
      </group>
      <group ref={right}><Model parts={w.right} /></group>
      <group ref={front}><Model parts={w.front} /></group>
    </>
  )
}

function Floor() {
  const map = useMemo(floorTexture, []), ao = useMemo(contactTexture, []), pin = useOffice((s) => s.pin), steer = useOffice((s) => s.steer)
  const ring = useRef<THREE.Mesh>(null), t = useRef(0)
  useEffect(() => { t.current = 0 }, [pin])
  useFrame((_, dt) => { t.current += dt; const m = ring.current; if (m) { m.scale.setScalar(1 + t.current * 0.7); (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t.current * 0.75) } })
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return
    const s = useOffice.getState()
    if (s.steer && s.selected) s.walkTo(s.selected, { x: e.point.x, z: e.point.z })
    else if (s.selected) s.select(null)
  }
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.004} receiveShadow onClick={click} onPointerMove={() => { if (steer) document.body.style.cursor = 'crosshair' }} onPointerOut={() => { document.body.style.cursor = '' }}>
        <planeGeometry args={[ROOM.w, ROOM.d]} /><meshStandardMaterial map={map} roughness={0.62} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.026} renderOrder={1}><planeGeometry args={[ROOM.w, ROOM.d]} /><meshBasicMaterial map={ao} transparent depthWrite={false} toneMapped={false} /></mesh>
      {pin && <mesh ref={ring} key={pin.n} position={[pin.x, 0.03, pin.z]} rotation-x={-Math.PI / 2} renderOrder={2}><ringGeometry args={[0.2, 0.27, 40]} /><meshBasicMaterial color="#2f63ff" transparent toneMapped={false} depthWrite={false} /></mesh>}
    </>
  )
}
function Glass() {
  return <>{([[-6, -4.2, 3.6, Math.PI / 2], [-9.45, -0.85, 3.1, 0]] as const).map(([x, z, w, h]) => <mesh key={x} position={[x, 1.12, z]} rotation-y={h}><planeGeometry args={[w, 2.1]} /><meshStandardMaterial color="#cfe4f5" transparent opacity={0.16} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh>)}</>
}

export function Office() {
  const fixed = useMemo(buildStatic, []), table = useMemo(buildTable, []), sofas = useMemo(buildSofas, []), lamps = useMemo(buildPendants, [])
  const meeting = useOffice((s) => !!s.meeting), who = useOffice((s) => s.selected && s.names[s.selected]), a = useOffice.getState()
  return (
    <>
      <Floor /><Walls /><Model parts={fixed} /><Model parts={lamps} /><Glass />
      {IDS.map((id) => <Workstation key={id} id={id} />)}
      <Whiteboard /><GamingStation />
      <Clickable parts={table} hint={meeting ? 'Akhiri rapat' : 'Mulai rapat tim'} at={[-8.35, 1.5, -3.5]} onUse={a.toggleMeeting} />
      <Clickable parts={sofas} hint={who ? `Ajak ${who} istirahat` : 'Istirahat bersama'} at={[-9.2, 1.35, 1.6]} onUse={a.rest} />
    </>
  )
}
