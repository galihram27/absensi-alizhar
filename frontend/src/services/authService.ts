import { api } from '@/lib/api'

export type Role = 'ADMIN' | 'GURU' | 'ORANG_TUA'

export type Profil = {
  id: number
  username: string | null
  nama: string
  role: Role
  harusGantiPassword: boolean
  isGuruPiket: boolean
  isGuruPiketHariIni: boolean
  isWaliKelas: boolean
  /** Server uji coba: aturan jam sekolah dilonggarkan, ditandai banner. */
  modeDemo: boolean
  guru?: { nip: string | null; mapel: string[]; kelasWali: string[] }
  anak?: { id: number; nama: string; kelas: string; aktif: boolean }[]
}

export async function login(input: { identifier: string; password: string; ingatPerangkat: boolean }) {
  const { data } = await api.post<Profil>('/auth/login', input)
  return data
}

export async function logout() {
  await api.post('/auth/logout')
}

export async function me() {
  const { data } = await api.get<Profil>('/auth/me')
  return data
}

export async function gantiPassword(input: { passwordLama: string; passwordBaru: string }) {
  await api.post('/auth/change-password', input)
}

/** Beranda tiap role setelah login. */
export function berandaRole(role: Role): string {
  return role === 'ADMIN' ? '/admin' : role === 'GURU' ? '/guru' : '/orang-tua'
}
