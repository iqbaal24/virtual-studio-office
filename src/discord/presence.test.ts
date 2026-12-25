import { describe, expect, it } from 'vitest'
import { DEFAULTS, interpret, linkedIds, readConfig, type Activity, type DiscordStatus } from './presence'

const p = (s: DiscordStatus, activities: Activity[] = [], more = {}) => ({ discord_status: s, discord_user: { id: '1', username: 'x' }, activities, ...more })
describe('presence Discord', () => {
  it.each([
    ['online', p('online'), 'working', 'Online di Discord'], ['idle', p('idle'), 'away', 'Idle di Discord'], ['dnd', p('dnd'), 'meeting', 'Jangan diganggu'], ['offline', p('offline'), 'away', 'Offline di Discord'],
    ['game', p('online', [{ type: 0, name: 'VALORANT' }]), 'gaming', 'Bermain VALORANT'],
    ['aplikasi kerja', p('dnd', [{ type: 0, name: 'Visual Studio Code' }]), 'working', 'Bekerja di Visual Studio Code'],
    ['idle saat game terbuka', p('idle', [{ type: 0, name: 'VALORANT' }]), 'away', 'Idle di Discord'],
    ['streaming', p('online', [{ type: 1, name: 'Twitch', details: 'Ngoding' }]), 'creative', 'Streaming Ngoding'],
    ['Spotify', p('online', [{ type: 2, name: 'Spotify' }], { listening_to_spotify: true, spotify: { song: 'Lagu', artist: 'A' } }), 'working', 'Mendengarkan Lagu'],
    ['status kustom', p('online', [{ type: 4, name: 'Custom Status', state: 'lembur' }]), 'working', 'lembur'],
  ] as const)('%s', (_, presence, target, text) => expect(interpret(presence as never, DEFAULTS)).toEqual({ target, text }))
  it('hanya anggota dengan ID sah yang dihitung', () => {
    const a = '123456789012345678', b = '223456789012345678', anggota = { ...DEFAULTS.anggota, manager: a, frontend: b }
    expect(linkedIds({}, DEFAULTS.anggota)).toEqual({})
    expect(linkedIds({}, anggota)).toEqual({ manager: a, frontend: b })
    expect(linkedIds({ manager: '', designer: '123', creator: b }, anggota)).toEqual({ frontend: b })
  })
  it('mengabaikan konfigurasi yang salah', () => {
    const c = readConfig({ anggota: { manager: 123456789012345678, designer: '123456789012345678', backend: 'nama' }, status: { idle: 'tidur', dnd: 'working' } })
    expect(c.anggota.manager).toBe(''); expect(c.anggota.designer).toBe('123456789012345678'); expect(c.anggota.backend).toBe('')
    expect(c.status.idle).toBe('away'); expect(c.status.dnd).toBe('working')
  })
})
