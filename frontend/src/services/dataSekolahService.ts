import { api } from '@/lib/api'
import { unduhFile } from '@/lib/unduh'

export type JenisKelamin = 'LAKI_LAKI' | 'PEREMPUAN'
export type FilterStatus = 'semua' | 'aktif' | 'nonaktif'

export type Kelas = {
  id: number
  namaKelas: string
  tingkat: number
  rombel: string
  waliKelas: string | null
  jumlahSiswaAktif: number
  jumlahSiswa: number
  persenAktif: number
}

export type Murid = { id: number; nis: string; nama: string; jenisKelamin: JenisKelamin | null; aktif: boolean }

export type DaftarMurid = {
  kelas: { id: number; namaKelas: string; waliKelas: string | null }
  data: Murid[]
  total: number
  page: number
  limit: number
}

export type DetailMurid = Murid & {
  kelas: string
  waliKelas: string | null
  orangTua: { id: number; nama: string; hubungan: 'AYAH' | 'IBU' | 'WALI' | null; noHp: string | null; email: string | null }[]
}

export type HasilSinkronisasi = {
  status: 'SUKSES' | 'GAGAL'
  ditambah: number
  diperbarui: number
  dinonaktifkan: number
  pesan: string
  waktu: string
}

export type LogSinkronisasi = {
  id: number
  status: 'BERJALAN' | 'SUKSES' | 'GAGAL'
  waktuMulai: string
  waktuSelesai: string | null
  pesan: string | null
}

export type FilterMurid = { search: string; status: FilterStatus }

/** Tanpa `tingkat` = semua kelas 7–9. */
export async function daftarKelas(tingkat?: number) {
  const { data } = await api.get<Kelas[]>('/admin/kelas', { params: { tingkat } })
  return data
}

export type HasilCariMurid = {
  id: number
  nis: string
  nama: string
  jenisKelamin: JenisKelamin | null
  kelas: string
  waliKelas: string | null
}

/** Autocomplete murid aktif (nama/NIS, minimal 2 huruf). */
export async function cariMurid(teks: string) {
  const { data } = await api.get<HasilCariMurid[]>('/admin/murid/search', { params: { q: teks } })
  return data
}

export async function daftarMurid(idKelas: number, filter: FilterMurid, page: number, limit: number) {
  const { data } = await api.get<DaftarMurid>(`/admin/kelas/${idKelas}/murid`, { params: { ...filter, page, limit } })
  return data
}

export async function detailMurid(id: number) {
  const { data } = await api.get<DetailMurid>(`/admin/murid/${id}`)
  return data
}

export async function eksporMurid(idKelas: number, filter: FilterMurid) {
  await unduhFile(`/admin/kelas/${idKelas}/murid/export`, filter, 'Daftar-Siswa.xlsx')
}

export async function jalankanSinkronisasi() {
  const { data } = await api.post<HasilSinkronisasi>('/admin/sync')
  return data
}

export async function sinkronisasiTerakhir() {
  const { data } = await api.get<LogSinkronisasi[]>('/admin/sync/logs', { params: { limit: 1 } })
  return data[0] ?? null
}
