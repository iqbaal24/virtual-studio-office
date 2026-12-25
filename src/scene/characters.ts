import type * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import manager from '../assets/characters/manager.glb'
import designer from '../assets/characters/designer.glb'
import frontend from '../assets/characters/frontend.glb'
import backend from '../assets/characters/backend.glb'
import creator from '../assets/characters/creator.glb'
import { IDS, type MemberId } from '../data/team'
import { useOffice } from '../store'

/** Ganti berkas GLB di sini. Model pengganti perlu memiliki klip dengan nama yang sama (lihat tipe `Clip`). */
const URLS: Record<MemberId, string> = { manager, designer, frontend, backend, creator }
export interface Model { scene: THREE.Group; animations: THREE.AnimationClip[] }
export const MODELS: Partial<Record<MemberId, Model>> = {}

async function bytes(url: string) {
  if (!url.startsWith('data:')) { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer() }
  const s = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  return b.buffer
}
export async function loadModels() {
  const loader = new GLTFLoader()
  for (const id of IDS) {
    try { const g = await loader.parseAsync(await bytes(URLS[id]), ''); MODELS[id] = { scene: g.scene, animations: g.animations } }
    catch (e) { console.warn(`Model ${id} gagal dimuat, memakai figur pengganti.`, e); useOffice.setState((s) => ({ failed: [...s.failed, id] })) }
    useOffice.setState((s) => ({ loaded: s.loaded + 1 }))
    await new Promise((r) => setTimeout(r))
  }
}
