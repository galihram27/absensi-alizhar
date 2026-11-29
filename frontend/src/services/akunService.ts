import { api } from '@/lib/api'
import type { Role } from './authService'

export type StatusAkun = 'AKTIF' | 'NONAKTIF'

export type Akun = {
  id: number
  role: Role
  status: StatusAkun
  username: string | null
  nama: string
  /** Email; bila kosong: username (guru/admin) atau NIK tersamar (orang tua). */
  identitas: string
  /** Mis. ["Guru Ampu", "Wali Kelas 7A"] atau ["Wali Murid 8B"]. */
  keterangan: string[]
  nikTersamar: string | null
  terakhirLogin: string | null
  harusGantiPassword: boolean
}

export type DaftarAkun = {
  data: Akun[]
  total: number
  page: number
  limit: number
  ringkasan: { total: number; guru: number; orangTua: number; admin: number }
}

export type Kandidat = { id: number; nama: string; keterangan: string }

export type InputBuatAkun =
  | { role: 'ADMIN'; nama: string; username: string }
  | { role: 'GURU'; idGuru: number; username: string }
  | { role: 'ORANG_TUA'; idOrangTua: number }

export async function daftar(params: { search: string; role?: Role; status?: StatusAkun; page: number; limit: number }) {
  const { data } = await api.get<DaftarAkun>('/admin/akun', { params })
  return data
}

export async function kandidat(role: 'GURU' | 'ORANG_TUA', search: string) {
  const { data } = await api.get<Kandidat[]>('/admin/akun/kandidat', { params: { role, search } })
  return data
}

export async function buat(input: InputBuatAkun) {
  const { data } = await api.post<{ id: number; passwordSementara: string }>('/admin/akun', input)
  return data
}

export async function ubah(id: number, input: { username?: string; status?: StatusAkun }) {
  const { data } = await api.patch<Akun>(`/admin/akun/${id}`, input)
  return data
}

export async function resetPassword(id: number) {
  const { data } = await api.post<{ passwordSementara: string }>(`/admin/akun/${id}/reset-password`)
  return data
}

export async function hapus(id: number) {
  await api.delete(`/admin/akun/${id}`)
}

export const LABEL_ROLE: Record<Role, string> = { ADMIN: 'Admin', GURU: 'Guru', ORANG_TUA: 'Orang Tua' }
