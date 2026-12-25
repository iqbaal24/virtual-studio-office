import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { MEMBER, type Clip, type MemberId } from '../data/team'
import { sim, SPEED } from '../sim/sim'
import { useOffice } from '../store'
import { MODELS } from './characters'

const WALK_CLIP_SPEED = 1.05

export function Character({ id }: { id: MemberId }) {
  const root = useRef<THREE.Group>(null!)
  const { select } = useOffice.getState()
  const selected = useOffice((s) => s.selected === id), hover = useOffice((s) => s.hovered === id), steer = useOffice((s) => s.steer)
  const agent = sim.get(id), model = MODELS[id]

  const rig = useMemo(() => {
    if (!model) return null
    const mixer = new THREE.AnimationMixer(model.scene)
    const actions = Object.fromEntries(model.animations.map((a) => [a.name, mixer.clipAction(a)])) as Partial<Record<Clip, THREE.AnimationAction>>
    model.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false } })
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.09, 18), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }))
    cup.castShadow = true; cup.visible = false
    model.scene.getObjectByName('handR')?.add(cup); cup.position.set(0.03, -0.075, 0.02)
    return { mixer, actions, cup, eyes: model.scene.getObjectByName('eyes'), now: '' as string }
  }, [model])
  useEffect(() => () => { rig?.mixer.stopAllAction(); rig?.cup.removeFromParent(); if (rig) rig.now = '' }, [rig])
  const blink = useRef(1 + Math.random() * 3)
  const q = useMemo(() => new THREE.Quaternion(), [])

  useFrame((_, dt) => {
    dt = Math.min(dt, 0.1)
    root.current.position.set(agent.x, 0, agent.z); root.current.rotation.y = agent.h
    if (!rig) return
    if (rig.now !== agent.clip) {
      const next = rig.actions[agent.clip] ?? rig.actions.idle, prev = rig.actions[rig.now as Clip]
      next?.reset().setEffectiveWeight(1).fadeIn(prev ? 0.38 : 0).play(); if (next && !prev) next.time = Math.random() * next.getClip().duration
      if (prev && prev !== next) prev.fadeOut(0.38)
      rig.now = agent.clip
    }
    if (rig.actions.walk) rig.actions.walk.timeScale = (Math.max(0.45, agent.speed / SPEED) * SPEED) / WALK_CLIP_SPEED
    rig.mixer.update(dt)
    rig.cup.visible = agent.clip === 'drink'
    if (rig.cup.visible) { rig.cup.parent!.getWorldQuaternion(q); root.current.getWorldQuaternion(rig.cup.quaternion); rig.cup.quaternion.premultiply(q.invert()) } // cangkir selalu tegak
    blink.current -= dt; if (blink.current < -0.14) blink.current = 2 + Math.random() * 3.5
    if (rig.eyes) rig.eyes.scale.y = blink.current < 0 ? 0.12 : 1
  })
  const over = (e: ThreeEvent<PointerEvent>) => { if (steer) return; e.stopPropagation(); useOffice.setState({ hovered: id }); document.body.style.cursor = 'pointer' }
  const out = () => { if (useOffice.getState().hovered === id) useOffice.setState({ hovered: null }); document.body.style.cursor = '' }
  const click = (e: ThreeEvent<MouseEvent>) => { if (steer || e.delta > 6) return; e.stopPropagation(); select(id) }

  return (
    <group ref={root}>
      {model ? <primitive object={model.scene} /> : <Mannequin color={MEMBER[id].color} />}
      <mesh position={[0, 0.86, 0.06]} onClick={click} onPointerOver={over} onPointerOut={out}>
        <boxGeometry args={[0.6, 1.72, 0.6]} /><meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
      {(selected || hover) && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} renderOrder={2}>
          <ringGeometry args={[0.4, selected ? 0.48 : 0.44, 48]} /><meshBasicMaterial color={selected ? '#2f63ff' : '#ffffff'} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  )
}

/** Figur pengganti bila berkas GLB gagal dimuat. */
function Mannequin({ color }: { color: string }) {
  const skin = '#d9a27c'
  return (
    <group>
      <mesh position={[0, 1.56, 0]} castShadow><sphereGeometry args={[0.13, 24, 18]} /><meshStandardMaterial color={skin} /></mesh>
      <mesh position={[0, 1.12, 0]} castShadow><capsuleGeometry args={[0.16, 0.36, 8, 20]} /><meshStandardMaterial color={color} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.09, 0.42, 0]} castShadow><capsuleGeometry args={[0.07, 0.68, 6, 14]} /><meshStandardMaterial color="#3f4656" /></mesh>
          <mesh position={[s * 0.23, 1.06, 0]} rotation-z={s * 0.16} castShadow><capsuleGeometry args={[0.045, 0.44, 6, 12]} /><meshStandardMaterial color={color} /></mesh>
        </group>
      ))}
    </group>
  )
}

