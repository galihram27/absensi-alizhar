import { api } from '@/lib/api'

export type Hubungan = 'AYAH' | 'IBU' | 'WALI'

export type OrangTua = {
  id: number
  nama: string
  /** Selalu tersamar, mis. "3171********0001" */
  nik: string
  email: string | null
  noHp: string | null
  akun: { status: 'AKTIF' | 'NONAKTIF' } | null
  anak: {
    id: number
    nis: string
    nama: string
    kelas: string
    waliKelas: string | null
    jenisKelamin: 'LAKI_LAKI' | 'PEREMPUAN' | null
    aktif: boolean
    hubungan: Hubungan | null
  }[]
}

export type DaftarOrangTua = {
  data: OrangTua[]
  total: number
  page: number
  limit: number
  ringkasan: { total: number; persenPunyaAkun: number; punyaWhatsapp: number }
}

export type InputBuatOrangTua = {
  nik: string
  nama: string
  email: string
  noHp: string
  anak: { idMurid: number; hubungan: Hubungan }[]
  buatAkun: boolean
}

export type InputUbahOrangTua = { nik?: string; nama: string; email: string; noHp: string }

export async function daftar(params: { search: string; idKelas?: number; page: number; limit: number }) {
  const { data } = await api.get<DaftarOrangTua>('/admin/orang-tua', { params })
  return data
}

export async function detail(id: number) {
  const { data } = await api.get<OrangTua>(`/admin/orang-tua/${id}`)
  return data
}

export async function buat(input: InputBuatOrangTua) {
  const { data } = await api.post<{ id: number; passwordSementara: string | null }>('/admin/orang-tua', input)
  return data
}

export async function ubah(id: number, input: InputUbahOrangTua) {
  const { data } = await api.patch<OrangTua>(`/admin/orang-tua/${id}`, input)
  return data
}

export async function hapus(id: number) {
  await api.delete(`/admin/orang-tua/${id}`)
}

export async function hubungkanMurid(id: number, idMurid: number, hubungan: Hubungan) {
  const { data } = await api.post<OrangTua>(`/admin/orang-tua/${id}/murid`, { idMurid, hubungan })
  return data
}

export async function lepasMurid(id: number, idMurid: number) {
  const { data } = await api.delete<OrangTua>(`/admin/orang-tua/${id}/murid/${idMurid}`)
  return data
}
