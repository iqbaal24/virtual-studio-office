import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Finish = 'matte' | 'gloss' | 'metal' | 'glow'
type V3 = [number, number, number]

/**
 * Perakit perabot: potongan sederhana digabung menjadi satu mesh per jenis permukaan,
 * sehingga satu ruangan penuh hanya memerlukan sedikit draw call.
 */
export class Kit {
  private parts = new Map<Finish, THREE.BufferGeometry[]>()
  private m = new THREE.Matrix4()
  private color = new THREE.Color()

  at(x: number, y: number, z: number, h: number, f: () => void) {
    const keep = this.m.clone()
    this.m.multiply(new THREE.Matrix4().makeRotationY(h).setPosition(x, y, z))
    f(); this.m.copy(keep)
    return this
  }
  add(geo: THREE.BufferGeometry, color: string, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], finish: Finish = 'matte') {
    const g = geo.index ? geo.toNonIndexed() : geo
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(...pos)).applyMatrix4(this.m)
    this.color.set(color)
    const n = g.attributes.position.count, c = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) this.color.toArray(c, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
    this.parts.set(finish, [...(this.parts.get(finish) ?? []), g])
    return this
  }
  box(w: number, h: number, d: number, pos: V3, color: string, o: { r?: number; rot?: V3; f?: Finish } = {}) {
    const r = o.r ?? 0
    return this.add(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), color, pos, o.rot, o.f)
  }
  cyl(r0: number, r1: number, h: number, pos: V3, color: string, o: { rot?: V3; f?: Finish; n?: number; open?: boolean } = {}) {
    return this.add(new THREE.CylinderGeometry(r0, r1, h, o.n ?? 20, 1, o.open), color, pos, o.rot, o.f)
  }
  ball(r: number, pos: V3, color: string, s: V3 = [1, 1, 1], f?: Finish) {
    return this.add(new THREE.SphereGeometry(r, 18, 12).scale(...s), color, pos, undefined, f)
  }
  build() {
    return [...this.parts].map(([finish, list]) => ({ finish, geometry: mergeGeometries(list)! }))
  }
}
