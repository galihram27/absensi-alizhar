import { api } from '@/lib/api'
import { unduhFile } from '@/lib/unduh'

export type StatusPembinaan = 'SEDANG' | 'SELESAI_MANUAL' | 'SELESAI_OTOMATIS'
export type TindakLanjut = 'ARAHAN_BK' | 'PANGGILAN_ORTU'

export type ItemKeterlambatan = {
  id: number
  idMurid: number
  nis: string
  nama: string
  kelas: string
  tingkat: number
  tanggal: string
  jamDatang: string
  pembinaanMulai: string
  /** pembinaanMulai + durasi pembinaan; dipakai untuk hitung mundur. */
  pembinaanBerakhir: string
  pembinaanDiselesaikanPada: string | null
  statusPembinaan: StatusPembinaan
  akumulasiBulanIni: number
  tindakLanjut: TindakLanjut | null
  catatan: string | null
  guruPiket: string
}

export type AntreanHariIni = {
  tanggal: string
  batasMasuk: string
  durasiPembinaanMenit: number
  pencatatan: { boleh: boolean; alasan: string | null }
  ringkasan: { total: number; berjalan: number; selesai: number }
  daftar: ItemKeterlambatan[]
}

export type HasilCariMurid = {
  idMurid: number
  nis: string
  nama: string
  kelas: string
  akumulasiBulanIni: number
  tindakLanjutJikaDicatat: TindakLanjut | null
  tercatatHariIniPukul: string | null
}

export type StatusFilterRiwayat = 'SEDANG' | 'SELESAI' | 'ARAHAN_BK' | 'PANGGILAN_ORTU'
export type FilterRiwayatPiket = { bulan: string; idKelas?: number; status?: StatusFilterRiwayat; search?: string }

export type RiwayatPiket = {
  bulan: string
  ringkasan: { totalCatatan: number; jumlahSiswa: number; sedangPembinaan: number; pembinaanSelesai: number; perluTindakLanjut: number }
  opsiKelas: { id: number; nama: string }[]
  ambang: { arahanBk: number; panggilanOrtu: number }
  durasiPembinaanMenit: number
  data: ItemKeterlambatan[]
  total: number
  page: number
  limit: number
}

export async function ambilDashboard() {
  const { data } = await api.get<AntreanHariIni>('/piket/dashboard')
  return data
}

export async function ambilAntreanHariIni() {
  const { data } = await api.get<AntreanHariIni>('/piket/keterlambatan/hari-ini')
  return data
}

export async function cariMurid(q: string) {
  const { data } = await api.get<HasilCariMurid[]>('/piket/murid/cari', { params: { q } })
  return data
}

export async function catatKeterlambatan(idMurid: number, catatan?: string) {
  const { data } = await api.post<ItemKeterlambatan>('/piket/keterlambatan', { idMurid, catatan: catatan || undefined })
  return data
}

export async function selesaikanPembinaan(id: number) {
  const { data } = await api.patch<ItemKeterlambatan>(`/piket/keterlambatan/${id}/selesai`)
  return data
}

export async function daftarRiwayat(filter: FilterRiwayatPiket, page: number, limit: number) {
  const { data } = await api.get<RiwayatPiket>('/piket/riwayat', { params: { ...filter, page, limit } })
  return data
}

export async function unduhRiwayat(filter: FilterRiwayatPiket, format: 'pdf' | 'xlsx') {
  await unduhFile('/piket/riwayat/export', { ...filter, format }, `Riwayat-Keterlambatan.${format}`)
}
