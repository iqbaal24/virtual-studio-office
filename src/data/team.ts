export type MemberId = 'manager' | 'designer' | 'frontend' | 'backend' | 'creator'
export type Status = 'working' | 'available' | 'meeting' | 'away' | 'break' | 'gaming'
export type Place = 'desk' | 'collab' | 'meeting' | 'coffee' | 'lounge' | 'creative' | 'gaming' | 'free'
export type Clip = 'idle' | 'walk' | 'type' | 'database' | 'design' | 'edit' | 'game' | 'manage' | 'sit' | 'listen' | 'relax' | 'present' | 'drink'

export interface Member {
  id: MemberId
  name: string
  role: string
  color: string
  workClip: Clip
  activity: string
  tasks: string[]
  skills: string[]
  about: string
}

/** Nama dan detail di bawah adalah data contoh. Ganti di sini, atau ubah nama langsung dari panel profil. */
export const TEAM: Member[] = [
  { id: 'manager', name: 'Raka', role: 'Studio Manager', color: '#27406b', workClip: 'manage', activity: 'Meninjau progres sprint',
    tasks: ['Meninjau progres sprint', 'Menyusun agenda rapat', 'Membagi prioritas tim'], skills: ['Kepemimpinan', 'Perencanaan', 'Komunikasi'], about: 'Mengelola pekerjaan dan memimpin tim.' },
  { id: 'designer', name: 'Naufal', role: 'UI/UX Designer', color: '#c9796a', workClip: 'design', activity: 'Mendesain layar aplikasi',
    tasks: ['Mendesain layar aplikasi', 'Merapikan komponen', 'Menyiapkan prototipe'], skills: ['Wireframe', 'Prototipe', 'Riset pengguna'], about: 'Mendesain tampilan yang jelas dan mudah dipakai.' },
  { id: 'frontend', name: 'Bima', role: 'Frontend Developer', color: '#2f8f83', workClip: 'type', activity: 'Menulis komponen antarmuka',
    tasks: ['Menulis komponen antarmuka', 'Merapikan tampilan tablet', 'Meninjau pull request'], skills: ['React', 'TypeScript', 'Three.js'], about: 'Menulis kode dan mengembangkan antarmuka.' },
  { id: 'backend', name: 'Dimas', role: 'Backend Developer', color: '#6b5a47', workClip: 'database', activity: 'Memeriksa kueri database',
    tasks: ['Memeriksa kueri database', 'Menyusun skema tabel', 'Menguji endpoint API'], skills: ['PostgreSQL', 'API', 'Keamanan'], about: 'Mengembangkan sistem dan database.' },
  { id: 'creator', name: 'Satria', role: 'Content Creator', color: '#c48a12', workClip: 'edit', activity: 'Mengedit video promosi',
    tasks: ['Mengedit video promosi', 'Menulis naskah konten', 'Memilih foto produk'], skills: ['Video', 'Copywriting', 'Fotografi'], about: 'Membuat konten dan mengedit materi kreatif.' },
]
export const MEMBER = Object.fromEntries(TEAM.map((m) => [m.id, m])) as Record<MemberId, Member>
export const IDS = TEAM.map((m) => m.id)

export const STATUS: Record<Status, { label: string; color: string; hint: string; place: Exclude<Place, 'free'> }> = {
  working: { label: 'Working', color: '#1f9d62', hint: 'Bekerja di meja', place: 'desk' },
  available: { label: 'Available', color: '#2a5bd7', hint: 'Siap berdiskusi', place: 'collab' },
  meeting: { label: 'In Meeting', color: '#8a4fd0', hint: 'Di ruang meeting', place: 'meeting' },
  break: { label: 'Break', color: '#d97a16', hint: 'Istirahat di lounge', place: 'lounge' },
  gaming: { label: 'Gaming', color: '#d6286f', hint: 'Bermain di gaming station', place: 'gaming' },
  away: { label: 'Away', color: '#77808c', hint: 'Meninggalkan meja', place: 'coffee' },
}
export const STATUSES = Object.keys(STATUS) as Status[]

export const PLACE: Record<Exclude<Place, 'free'>, { label: string; status: Status }> = {
  desk: { label: 'Meja kerja', status: 'working' },
  collab: { label: 'Meja kolaborasi', status: 'available' },
  meeting: { label: 'Ruang meeting', status: 'meeting' },
  lounge: { label: 'Lounge', status: 'break' },
  creative: { label: 'Creative studio', status: 'working' },
  gaming: { label: 'Gaming station', status: 'gaming' },
  coffee: { label: 'Pojok kopi', status: 'away' },
}
