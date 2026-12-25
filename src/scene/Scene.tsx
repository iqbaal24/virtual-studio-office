import { useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { IDS } from '../data/team'
import { useOffice, type Light } from '../store'
import { CameraRig, FOV } from './CameraRig'
import { Character } from './Character'
import { LabelLayout } from './Labels'
import { Office } from './Office'

const LIGHT: Record<Light, { sun: string; power: number; pos: [number, number, number]; sky: string; ground: string; hemi: number; env: number; exposure: number }> = {
  siang: { sun: '#fff1da', power: 3.1, pos: [-7, 11, -8.5], sky: '#eaf2ff', ground: '#cdb596', hemi: 1.15, env: 0.5, exposure: 1 },
  sore: { sun: '#ffb070', power: 3.6, pos: [-10, 6.5, -8], sky: '#ffd9bd', ground: '#a8795a', hemi: 0.95, env: 0.38, exposure: 1 },
  malam: { sun: '#93a9ff', power: 0.65, pos: [-7, 11, -8], sky: '#7183c4', ground: '#3b3140', hemi: 0.55, env: 0.12, exposure: 1.05 },
}
function Lights() {
  const { light, quality } = useOffice((s) => s.settings), L = LIGHT[light], { gl, scene } = useThree()
  const sun = useMemo(() => { const l = new THREE.DirectionalLight(); Object.assign(l.shadow.camera, { left: -15, right: 15, top: 14, bottom: -14, near: 1, far: 34 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.025; l.shadow.radius = 3; return l }, [])
  useEffect(() => {
    const p = new THREE.PMREMGenerator(gl), rt = p.fromScene(new RoomEnvironment(), 0.03); scene.environment = rt.texture
    return () => { rt.dispose(); p.dispose() }
  }, [gl, scene])
  useEffect(() => { scene.environmentIntensity = L.env; gl.toneMappingExposure = L.exposure }, [L, gl, scene])
  useEffect(() => { const n = quality === 'tinggi' ? 4096 : 2048; sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.mapSize.set(n, n); sun.castShadow = quality !== 'ringan' }, [quality, sun])
  return (
    <>
      <hemisphereLight args={[L.sky, L.ground, L.hemi]} />
      <primitive object={sun} position={L.pos} color={L.sun} intensity={L.power} />
      <directionalLight position={[6, 9, 12]} intensity={light === 'malam' ? 0.18 : 0.55} color={L.sky} />
      {light === 'malam' && ([[-8.35, 2, -3.5, 14, '#ffd39b'], [-0.4, 2.1, 4.1, 12, '#ffd39b'], [-9.9, 1.8, 1.9, 10, '#ffd39b'], [-0.6, 2.6, -1.6, 20, '#ffd39b'], [9.2, 2, 1, 12, '#ffd39b'], [5.55, 1.9, 2, 16, '#ff5fb0']] as const).map(([x, y, z, i, c]) => <pointLight key={x} position={[x, y, z]} intensity={i} distance={9} decay={1.8} color={c} />)}
    </>
  )
}
export default function Scene() {
  const q = useOffice((s) => s.settings.quality), [scale, setScale] = useState(1)
  const max = { ringan: 1, standar: 1.75, tinggi: 2 }[q], dpr = Math.max(0.75, Math.min(devicePixelRatio || 1, max) * scale)
  return (
    <Canvas shadows={{ type: THREE.PCFSoftShadowMap }} dpr={dpr} camera={{ fov: FOV, near: 1.2, far: 160, position: [4, 15, 22] }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, powerPreference: 'high-performance' }} style={{ touchAction: 'none' }} aria-label="Kantor virtual 3D" role="application">
      {q !== 'tinggi' && <PerformanceMonitor onDecline={() => setScale((s) => Math.max(0.6, s - 0.15))} onIncline={() => setScale((s) => Math.min(1, s + 0.1))} flipflops={4} />}
      <Lights /><Office />{IDS.map((id) => <Character key={id} id={id} />)}<LabelLayout /><CameraRig />
    </Canvas>
  )
}
