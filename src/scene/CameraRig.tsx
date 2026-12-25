import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as Impl } from 'three-stdlib'
import { sim } from '../sim/sim'
import { useOffice, type Shot } from '../store'
import { HX, HZ } from '../sim/layout'

interface Pose { t: [number, number, number]; r: number; th: number; ph: number }
const SHOTS: Record<Shot, Pose> = {
  awal: { t: [-0.35, 0, 0.15], r: 0, th: 0.12, ph: 0.9 }, atas: { t: [0, 0, 0], r: 0, th: 0, ph: 0.06 },
  workspace: { t: [-0.8, 0.8, -0.9], r: 11, th: 0.3, ph: 1.08 }, meeting: { t: [-8.4, 0.9, -3.5], r: 8.2, th: 0.55, ph: 1.02 }, creative: { t: [9.1, 0.9, 0.7], r: 8, th: -0.45, ph: 1.08 },
  lounge: { t: [-8.6, 0.6, 2.5], r: 8, th: 0.62, ph: 1.05 }, coffee: { t: [9.4, 0.8, 4.5], r: 7.5, th: -0.7, ph: 1.08 }, collab: { t: [-0.4, 0.8, 4.1], r: 7.5, th: 0.35, ph: 1.08 }, gaming: { t: [5.5, 0.7, 1.9], r: 10, th: 0.42, ph: 0.98 },
}
export const FOV = 30
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function CameraRig() {
  const ctl = useRef<Impl>(null!), goal = useRef<{ t: THREE.Vector3; s: THREE.Spherical } | null>(null)
  const { camera, size } = useThree()
  const cmd = useOffice((s) => s.camera), follow = useOffice((s) => s.follow ? s.selected : null)
  const aspect = size.width / size.height
  const pose = (shot: Shot) => {
    const p = SHOTS[shot], tan = Math.tan((FOV * Math.PI) / 360)
    const fit = shot === 'atas' ? Math.max(11.8 / (tan * aspect), 7.2 / tan) : Math.max(11.5 / (tan * aspect) + 4, 22)
    if (shot === 'awal' && aspect < 0.8) return { t: new THREE.Vector3(-0.8, 0, -0.9), s: new THREE.Spherical(5.4 / (tan * aspect) + 2, 0.86, p.th) } // layar tegak: fokus ke tim
    return { t: new THREE.Vector3(...p.t), s: new THREE.Spherical(p.r ? p.r * Math.max(1, 1.15 / aspect) : fit, p.ph, p.th) }
  }
  const place = (g: { t: THREE.Vector3; s: THREE.Spherical }) => { camera.position.setFromSpherical(g.s).add(g.t); ctl.current.target.copy(g.t); ctl.current.update() }
  const current = () => ({ t: ctl.current.target.clone(), s: new THREE.Spherical().setFromVector3(camera.position.clone().sub(ctl.current.target)) })

  // pandangan awal, disesuaikan lagi bila ukuran layar berubah sebelum pengguna menggerakkan kamera
  const touched = useRef(false)
  useEffect(() => { if (!touched.current) place(pose('awal')) }, [aspect])
  useEffect(() => {
    if (!cmd) return
    touched.current = cmd.kind !== 'shot' || cmd.shot !== 'awal'
    const g = goal.current ?? current()
    if (cmd.kind === 'shot') { const p = pose(cmd.shot); const now = current().s.theta; p.s.theta += Math.round((now - p.s.theta) / (2 * Math.PI)) * 2 * Math.PI; goal.current = p }
    if (cmd.kind === 'orbit') { g.s.theta += cmd.d; goal.current = g }
    if (cmd.kind === 'zoom') { g.s.radius = THREE.MathUtils.clamp(g.s.radius * cmd.f, 4, 60); goal.current = g }
    if (still() && goal.current) { place(goal.current); goal.current = null }
  }, [cmd])
  useEffect(() => { if (follow) { const g = current(); g.s.radius = Math.min(g.s.radius, 9); goal.current = g; touched.current = true } }, [follow])

  useFrame((_, dt) => {
    const a = follow ? sim.get(follow) : null, k = 1 - Math.exp(-Math.min(dt, 0.1) * 5)
    if (a && !goal.current) { const d = new THREE.Vector3(a.x, 0.9, a.z).sub(ctl.current.target).multiplyScalar(k); ctl.current.target.add(d); camera.position.add(d); ctl.current.update(); return }
    const g = goal.current
    if (!g) return
    if (a) g.t.set(a.x, 0.9, a.z)
    const c = current(); c.t.lerp(g.t, k); c.s.radius += (g.s.radius - c.s.radius) * k; c.s.phi += (g.s.phi - c.s.phi) * k; c.s.theta += (g.s.theta - c.s.theta) * k
    // sudut dari setFromVector3 selalu dalam ±π, jadi samakan putarannya dengan tujuan
    const turn = g.s.theta - current().s.theta; if (Math.abs(turn) > Math.PI) g.s.theta -= Math.sign(turn) * 2 * Math.PI
    place(c)
    if (c.t.distanceTo(g.t) + Math.abs(c.s.radius - g.s.radius) + Math.abs(c.s.theta - g.s.theta) * 5 + Math.abs(c.s.phi - g.s.phi) * 5 < 0.04) goal.current = null
  })
  return (
    <OrbitControls ref={ctl} makeDefault enableDamping dampingFactor={0.12} minDistance={3.5} maxDistance={60} minPolarAngle={0.05} maxPolarAngle={1.42}
      onStart={() => { goal.current = null; touched.current = true }}
      onChange={() => { const t = ctl.current?.target; if (t) { t.x = THREE.MathUtils.clamp(t.x, -HX, HX); t.z = THREE.MathUtils.clamp(t.z, -HZ, HZ); t.y = THREE.MathUtils.clamp(t.y, 0, 2) } }} />
  )
}
