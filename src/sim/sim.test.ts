import { describe, expect, it } from 'vitest'
import { IDS, type Place } from '../data/team'
import { COFFEE, COLLAB, CREATIVE, DESKS, GAMING, LOUNGE, MEETING, PRESENTER } from './layout'
import { clear, findPath } from './pathfinding'
import { OfficeSim } from './sim'

const PLACES = ['desk', 'meeting', 'lounge', 'coffee', 'collab', 'creative', 'gaming'] as const
const DT = 1 / 60

/** Menjalankan simulasi sambil memastikan tidak ada yang menembus perabot, dinding, atau orang lain. */
function run(sim: OfficeSim, seconds: number) {
  let closest = Infinity
  for (let t = 0; t < seconds; t += DT) {
    sim.step(DT)
    for (const a of sim.agents) {
      if (a.phase === 'walk') expect(clear(a.x, a.z, 0.18), `${a.id} menembus objek di ${a.x.toFixed(2)}, ${a.z.toFixed(2)}`).toBe(true)
      for (const b of sim.agents) if (a.id < b.id && (a.phase === 'walk' || b.phase === 'walk') && [a, b].every((c) => c.phase === 'walk' || !c.from.seat)) closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z))
    }
  }
  return closest
}
const settled = (sim: OfficeSim) => sim.agents.every((a) => a.phase === 'settled')

describe('tata letak', () => {
  it('setiap titik tujuan dapat dijangkau dari meja mana pun', () => {
    for (const s of [...Object.values(DESKS), PRESENTER, ...MEETING, ...LOUNGE, ...COFFEE, ...COLLAB, ...CREATIVE, ...GAMING]) {
      const p = { x: s.ax ?? s.x, z: s.az ?? s.z }
      expect(clear(p.x, p.z, 0.2), `titik terhalang ${JSON.stringify(s)}`).toBe(true)
      expect(findPath({ x: DESKS.frontend.ax!, z: DESKS.frontend.az! }, p)).not.toBeNull()
    }
  })
})

describe('pergerakan', () => {
  it('seluruh tim dapat berpindah bersama ke setiap area', () => {
    const sim = new OfficeSim()
    for (const place of [...PLACES, ...[...PLACES].reverse()]) {
      IDS.forEach((id) => sim.goTo(id, place))
      expect(run(sim, 25)).toBeGreaterThan(0.4)
      expect(settled(sim), `belum tiba di ${place}: ${sim.agents.filter((a) => a.phase !== 'settled').map((a) => a.id)}`).toBe(true)
      expect(sim.agents.every((a) => a.place === place)).toBe(true)
    }
  })
  it('anggota yang tidak hadir tidak ikut simulasi dan kembali dari mejanya', () => {
    const sim = new OfficeSim()
    sim.goTo('backend', 'lounge'); run(sim, 3)
    sim.setPresent(['manager', 'frontend'])
    expect(sim.agents.map((a) => a.id)).toEqual(['manager', 'frontend'])
    sim.goTo('manager', 'meeting'); sim.goTo('frontend', 'lounge'); run(sim, 25)
    expect(settled(sim)).toBe(true)
    sim.setPresent([...IDS])
    const b = sim.get('backend')
    expect([b.x, b.z, b.phase, b.place]).toEqual([DESKS.backend.x, DESKS.backend.z, 'settled', 'desk'])
    expect(sim.get('frontend').place).toBe('lounge')
  })
  it('perintah acak yang saling menyela tidak pernah menembus objek', () => {
    let seed = 7
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const sim = new OfficeSim()
    for (let i = 0; i < 120; i++) {
      const id = IDS[Math.floor(rnd() * 5)]
      if (rnd() < 0.4) sim.walkTo(id, { x: rnd() * 22 - 11, z: rnd() * 12 - 6 })
      else sim.goTo(id, PLACES[Math.floor(rnd() * 7)] as Exclude<Place, 'free'>)
      expect(run(sim, rnd() * 4)).toBeGreaterThan(0.4)
    }
    run(sim, 40)
    expect(settled(sim)).toBe(true)
  })
})
