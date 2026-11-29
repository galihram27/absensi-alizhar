import { api } from '@/lib/api'
import { unduhFile } from '@/lib/unduh'

export type TipeLaporan = 'kehadiran' | 'keterlambatan' | 'aktivitas' | 'izin'
export type FormatEkspor = 'pdf' | 'xlsx'

/** Filter yang dikirim ke API laporan. */
export type FilterLaporan = { dari: string; sampai: string; tingkat?: number; idKelas?: number; search?: string }

export type Halaman<T> = { data: T[]; total: number; page: number; limit: number }

export type RekapRombel = {
  idKelas: number
  namaKelas: string
  tingkat: number
  jumlahSiswa: number
  hadir: number
  izin: number
  sakit: number
  alfa: number
  tercatat: number
  persenHadir: number | null
  terlambat: number
  terlambatTinggi: boolean
}

export type BarisKeterlambatan = {
  id: number
  tanggal: string
  jamDatang: string
  nis: string
  nama: string
  kelas: string
  guruPiket: string
  statusPembinaan: 'SEDANG' | 'SELESAI_MANUAL' | 'SELESAI_OTOMATIS'
  labelPembinaan: string
  catatan: string | null
}

export type BarisAktivitas = { id: number; waktu: string; jenis: string; labelJenis: string; deskripsi: string; pelaku: string }

export type BarisIzin = {
  id: number
  diajukanPada: string
  labelJenis: string
  tanggalMulai: string
  tanggalSelesai: string
  alasan: string
  status: 'MENUNGGU' | 'DISETUJUI' | 'DITOLAK'
  labelStatus: string
  nis: string
  nama: string
  kelas: string
  orangTua: string
  verifikator: string | null
  adaLampiran: boolean
}

export async function daftar<T>(tipe: TipeLaporan, filter: FilterLaporan, page: number, limit: number) {
  const { data } = await api.get<Halaman<T>>(`/admin/laporan/${tipe}`, { params: { ...filter, page, limit } })
  return data
}

export async function unduh(tipe: TipeLaporan, filter: FilterLaporan, format: FormatEkspor) {
  await unduhFile(`/admin/laporan/${tipe}/export`, { ...filter, format }, `Laporan-${tipe}.${format}`)
}

/** "Unduh Rincian" satu rombel (rekap per murid). */
export async function unduhRincian(idKelas: number, filter: FilterLaporan, format: FormatEkspor) {
  await unduhFile(`/admin/laporan/kehadiran/${idKelas}/rincian`, { dari: filter.dari, sampai: filter.sampai, format }, `Rincian-Kehadiran.${format}`)
}
