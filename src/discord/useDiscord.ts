import { useEffect, useState } from 'react'
import { IDS, STATUS, type MemberId } from '../data/team'
import { useOffice } from '../store'
import { connect, DEFAULTS, interpret, linkedIds, readConfig, type Presence } from './presence'

const pending = new Map<MemberId, Presence>()
const timers = new Map<MemberId, number>()
const HOLD = 1200 // status yang berkedip sesaat tidak membuat karakter bolak-balik
const PATIENCE = 6000 // batas menunggu Discord saat situs baru dibuka

function apply(id: MemberId, p: Presence) {
  const s = useOffice.getState()
  if (s.meeting) { pending.set(id, p); return } // rapat tim di aplikasi diselesaikan dulu
  const { target, text } = interpret(p, s.discordConfig), old = s.discord[id]
  const status = target === 'creative' ? 'working' as const : target, u = p.discord_user
  useOffice.setState((x) => ({
    discord: { ...x.discord, [id]: { online: p.discord_status, text, status, target, avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.webp?size=128` : null } },
    names: x.customNames.includes(id) ? x.names : { ...x.names, [id]: (u.global_name || u.username).slice(0, 18) },
  }))
  if (old?.target !== target) {
    if (target === 'creative') s.goTo(id, 'creative')
    else if (s.status[id] !== status || s.place[id] !== STATUS[status].place) s.setStatus(id, status, true)
  }
  if (old?.text !== text) useOffice.getState().note(`${useOffice.getState().names[id]}: ${text}`)
}
function queue(id: MemberId, p: Presence) { clearTimeout(timers.get(id)); timers.set(id, window.setTimeout(() => apply(id, p), HOLD)) }

export function useDiscord() {
  const local = useOffice((s) => s.discordLocal), cfg = useOffice((s) => s.discordConfig), [configured, setConfigured] = useState(false), meeting = useOffice((s) => !!s.meeting)
  useEffect(() => {
    const t = setTimeout(() => useOffice.setState({ synced: true }), PATIENCE)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (location.protocol === 'file:') { setConfigured(true); return }
    fetch('./discord.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) useOffice.setState({ discordConfig: readConfig(j) }) }).catch(() => {}).finally(() => setConfigured(true))
  }, [])
  const linked = linkedIds(local, cfg.anggota), key = IDS.map((id) => linked[id] ?? '').join(',')
  useEffect(() => {
    const ids = key.split(','), who = new Map<string, MemberId>()
    IDS.forEach((m, i) => { if (ids[i]) who.set(ids[i], m) })
    useOffice.setState({ discord: {}, discordMissing: [], discordLink: who.size ? 'connecting' : 'off' })
    if (!who.size) return
    const stop = connect(cfg.server || DEFAULTS.server, [...who.keys()], {
      link: (discordLink) => useOffice.setState({ discordLink }),
      init: (all) => {
        useOffice.setState({ discordMissing: [...who].filter(([d]) => !all[d]).map(([, m]) => m) })
        for (const [d, m] of who) if (all[d]) apply(m, all[d])
        useOffice.setState({ synced: true })
      },
      update: (p) => { const m = who.get(p.discord_user?.id); if (m) { queue(m, p); useOffice.setState((s) => ({ discordMissing: s.discordMissing.filter((x) => x !== m) })) } },
    })
    return () => { stop(); timers.forEach((t) => clearTimeout(t)); timers.clear(); pending.clear() }
  }, [key, cfg])
  const empty = !Object.keys(linked).length
  useEffect(() => { if (configured && empty) useOffice.setState({ synced: true }) }, [configured, empty])
  useEffect(() => { if (!meeting) { const all = [...pending]; pending.clear(); for (const [id, p] of all) apply(id, p) } }, [meeting])
}
