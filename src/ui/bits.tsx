import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { STATUS, type MemberId, type Status } from '../data/team'
import { useOffice } from '../store'
import manager from '../assets/avatars/manager.webp'
import designer from '../assets/avatars/designer.webp'
import frontend from '../assets/avatars/frontend.webp'
import backend from '../assets/avatars/backend.webp'
import creator from '../assets/avatars/creator.webp'

const FACE: Record<MemberId, string> = { manager, designer, frontend, backend, creator }
/** Foto profil Discord bila tersambung; kembali ke potret karakter bila tidak ada atau gagal dimuat. */
export function Avatar({ id, size = 44, className = '' }: { id: MemberId; size?: number; className?: string }) {
  const d = useOffice((s) => s.discord[id]), [bad, setBad] = useState('')
  const src = d?.avatar && d.avatar !== bad ? d.avatar : FACE[id]
  return <img src={src} onError={() => d?.avatar && setBad(d.avatar)} width={size} height={size} alt="" className={`shrink-0 rounded-full object-cover ${d?.online === 'offline' ? 'grayscale' : ''} ${className}`} style={{ width: size, height: size }} />
}
export const Dot = ({ s }: { s: Status }) => <i className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: STATUS[s].color }} />
export const Badge = ({ s }: { s: Status }) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium"><Dot s={s} />{STATUS[s].label}</span>
export function Btn({ kind = 'soft', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'soft' | 'solid' | 'ghost' }) {
  const k = { soft: 'bg-soft hover:bg-line text-ink', solid: 'bg-accent text-on hover:opacity-90', ghost: 'hover:bg-soft text-ink' }[kind]
  return <button {...p} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${k} ${className}`} />
}
export const Title = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => <div><h2 className="text-lg font-semibold leading-tight">{children}</h2>{sub && <p className="mt-1 text-sm text-mute">{sub}</p>}</div>
export const H3 = ({ children }: { children: ReactNode }) => <h3 className="text-sm font-semibold">{children}</h3>
export const Logo = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><path className="fill-accent" d="M16 2 29 9.2v13.6L16 30 3 22.8V9.2ZM16 6.2 7.6 10.9 16 15.6l8.4-4.7ZM6.4 13.6v7.3L14.3 25.3V18Z" /><path fill="#f0803c" d="M17.7 18l7.9-4.4v7.3l-7.9 4.4Z" /></svg>
)
export const useName = (id: MemberId) => useOffice((s) => s.names[id])
