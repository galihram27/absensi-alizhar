import { api } from '@/lib/api'

export type RingkasanPublik = { jumlahSiswaAktif: number; tahunAjaran: { label: string } | null }

export type TahunAjaranAktif = {
  nama: string
  semester: 'GANJIL' | 'GENAP'
  label: string
  tanggalMulai: string
  tanggalSelesai: string
  pekanKe: number | null
}

export async function ringkasanPublik() {
  const { data } = await api.get<RingkasanPublik>('/publik/ringkasan')
  return data
}

export async function tahunAjaranAktif() {
  const { data } = await api.get<TahunAjaranAktif | null>('/tahun-ajaran/aktif')
  return data
}

export async function ambilWaktuServer() {
  const { data } = await api.get<{ sekarang: string }>('/waktu')
  return data
}
