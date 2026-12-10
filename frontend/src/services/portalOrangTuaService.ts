import type { StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'
import { api } from '@/lib/api'

// API portal Orang Tua (/api/orang-tua/*). Data admin tentang orang tua ada di orangTuaService.ts.

export type Anak = {
  id: number
  nis: string
  nama: string
  kelas: string
  waliKelas: string | null
  aktif: boolean
}

export type StatusPembinaan = 'SEDANG' | 'SELESAI_MANUAL' | 'SELESAI_OTOMATIS'

export type SesiPresensi = {
  idJadwal: number
  jamKeMulai: number
  jamKeSelesai: number
  /** "07:15" */
  mulai: string
  selesai: string
  mapel: string
  guru: string
  status: StatusKehadiran
  /** ISO; null bila guru belum menyimpan presensi sesi ini. */
  waktuInput: string | null
  pencatat: string | null
  sudahDimulai: boolean
}

export type PresensiHarian = {
  tanggal: string
  hariSekolah: boolean
  /** null bila belum ada presensi hari itu. */
  statusHarian: StatusKehadiran | null
  ringkasanJam: string
  jumlahSesi: number
  jumlahTercatat: number
  jumlahHadir: number
  duaJalurSinkron: boolean
  gerbang: { jamTiba: string; guruPiket: string; statusPembinaan: StatusPembinaan } | null
  sesi: SesiPresensi[]
}

export type RingkasanBulan = {
  hariEfektif: number
  hadir: number
  hadirTerlambat: number
  izin: number
  sakit: number
  alfa: number
  persenHadir: number | null
}

export type DashboardOrangTua = {
  murid: Anak
  hariIni: PresensiHarian
  bulan: string
  ringkasanBulan: RingkasanBulan
  keterlambatan: { jumlahBulanIni: number; tindakLanjut: 'ARAHAN_BK' | 'PANGGILAN_ORTU' | null; batasMasuk: string }
}

/** Ringkasan satu periode + jumlah catatan terlambat di gerbang & jumlah sesi Alfa. */
export type RingkasanPeriode = RingkasanBulan & { terlambat: number; alfaSesi: number }

export type PeriodeHarian = 'MINGGU' | 'BULAN'

export type HariKehadiran = {
  tanggal: string
  /** false = hari itu belum tiba (tab Minggu ini). */
  berlangsung: boolean
  /** null bila belum ada presensi hari itu. */
  status: StatusKehadiran | null
  jamTiba: string | null
  /** Status null = belum berlangsung; MENUNGGU = sudah berlangsung tetapi belum diabsen. */
  sesi: { jamKeMulai: number; jamKeSelesai: number; status: StatusKehadiran | null }[]
}

export type KehadiranHarian = {
  periode: PeriodeHarian
  dari: string
  sampai: string
  pekanKe: number | null
  kolomJam: { jamKeMulai: number; jamKeSelesai: number }[]
  hari: HariKehadiran[]
  ringkasan: RingkasanPeriode
}

export type BulanSemester = RingkasanPeriode & { bulan: string; berjalan: boolean }

export type KehadiranSemester = {
  semester: 'GANJIL' | 'GENAP'
  namaTahunAjaran: string
  dari: string
  sampai: string
  bulan: BulanSemester[]
  ringkasan: RingkasanPeriode
}

/** TERLAMBAT = catatan gerbang; HADIR_TERLAMBAT = sesi yang dimulai sebelum anak tiba. */
export type StatusBarisRiwayat = 'HADIR' | 'HADIR_TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALFA' | 'TERLAMBAT'
export type FilterStatusRiwayat = 'HADIR' | 'TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALFA'

export type BarisRiwayat = {
  kunci: string
  tanggal: string
  jenis: 'SESI' | 'GERBANG'
  jamKeMulai: number | null
  jamKeSelesai: number | null
  mapel: string
  guru: string | null
  status: StatusBarisRiwayat
  keterangan: string | null
}

export type RiwayatSesi = { dari: string; sampai: string; data: BarisRiwayat[]; total: number; page: number; limit: number }
export type FilterRiwayatSesi = { dari: string; sampai: string; status?: FilterStatusRiwayat }

export type Aktivitas = {
  id: string
  jenis: 'PRESENSI' | 'NOTIFIKASI'
  waktu: string
  judul: string
  keterangan: string
  status: StatusKehadiran | null
}

export async function daftarAnak() {
  const { data } = await api.get<Anak[]>('/orang-tua/anak')
  return data
}

export async function ambilDashboard(idMurid: number) {
  const { data } = await api.get<DashboardOrangTua>(`/orang-tua/anak/${idMurid}/dashboard`)
  return data
}

export async function ambilKehadiranHarian(idMurid: number, periode: PeriodeHarian, bulan?: string) {
  const { data } = await api.get<KehadiranHarian>(`/orang-tua/anak/${idMurid}/kehadiran/harian`, { params: { periode, bulan } })
  return data
}

export async function ambilKehadiranSemester(idMurid: number) {
  const { data } = await api.get<KehadiranSemester>(`/orang-tua/anak/${idMurid}/kehadiran/semester`)
  return data
}

export async function ambilRiwayatSesi(idMurid: number, filter: FilterRiwayatSesi, page: number, limit: number) {
  const { data } = await api.get<RiwayatSesi>(`/orang-tua/anak/${idMurid}/riwayat/sesi`, { params: { ...filter, page, limit } })
  return data
}

export async function ambilAktivitas(idMurid: number) {
  const { data } = await api.get<Aktivitas[]>('/orang-tua/aktivitas', { params: { idMurid } })
  return data
}
