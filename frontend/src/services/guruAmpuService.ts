import { api } from '@/lib/api'
import { unduhFile } from '@/lib/unduh'

export type Hari = 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT'

export type StatusSesiGuru = 'SELESAI' | 'BELUM_DIABSEN' | 'MENUNGGU'

export type SesiGuru = {
  idJadwal: number
  hari: Hari
  tanggal: string
  sesiKe: number
  jamKeMulai: number
  jamKeSelesai: number
  jamMulai: string
  jamSelesai: string
  kelas: { id: number; nama: string }
  mapel: { id: number; nama: string }
  ruang: { nama: string; gedung: string | null }
  jumlahSiswa: number
  status: StatusSesiGuru
}

export type RingkasanSesi = { total: number; selesai: number; belumDiabsen: number; menunggu: number }

export type RekapPekan = {
  persenHadir: number | null
  hadir: number
  izinSakit: number
  alfa: number
  perHari: { hari: Hari; tanggal: string; persenHadir: number | null }[]
}

export type DashboardGuru = {
  tanggal: string
  ringkasanHariIni: RingkasanSesi
  kelasDiampu: { jumlahRombel: number; daftar: { id: number; nama: string }[]; jumlahSiswa: number }
  absensiBelumDiisi: { idJadwal: number; namaKelas: string; sesiKe: number }[]
  sesiHariIni: SesiGuru[]
  rekapPekan: RekapPekan
}

export type JadwalGuru = {
  tanggal: string
  agendaHariIni: RingkasanSesi
  siswaTerjadwal: { jumlahSiswa: number; jumlahRombel: number; rataRataKehadiran: number | null }
  opsiKelas: { id: number; nama: string }[]
  opsiMapel: { id: number; nama: string }[]
  sesi: SesiGuru[]
}

export type FilterJadwal = { hari?: Hari; idKelas?: number; idMapel?: number }

export async function ambilDashboard() {
  const { data } = await api.get<DashboardGuru>('/guru/dashboard')
  return data
}

export async function ambilJadwal(filter: FilterJadwal) {
  const { data } = await api.get<JadwalGuru>('/guru/jadwal', { params: filter })
  return data
}

// ── Absensi pelajaran (Fase 11) ──

export type StatusPresensi = 'HADIR' | 'IZIN' | 'SAKIT' | 'ALFA'
export type JenisIzin = 'SAKIT' | 'IZIN_KELUARGA' | 'DISPENSASI'
export type JenisKelamin = 'LAKI_LAKI' | 'PEREMPUAN'

export type InfoSesi = {
  idJadwal: number
  tanggal: string
  hari: Hari
  sesiKe: number
  jamKeMulai: number
  jamKeSelesai: number
  jamMulai: string
  jamSelesai: string
  kelas: { id: number; nama: string }
  mapel: { id: number; nama: string }
  ruang: { nama: string; gedung: string | null }
}

export type MuridPresensi = {
  idMurid: number
  nis: string
  nama: string
  jenisKelamin: JenisKelamin | null
  /** null = belum dipilih. */
  status: StatusPresensi | null
  izinDisetujui: JenisIzin | null
}

export type AbsensiSesi = {
  sesi: InfoSesi
  pekanKe: number | null
  /** TERKUNCI = tanggal sesi sudah lewat, hanya bisa dilihat. */
  akses: 'TERBUKA' | 'TERKUNCI'
  sudahDisimpan: boolean
  waktuSubmit: string | null
  murid: MuridPresensi[]
}

export async function ambilAbsensi(idJadwal: number, tanggal?: string) {
  const { data } = await api.get<AbsensiSesi>(`/guru/absensi/${idJadwal}`, { params: { tanggal } })
  return data
}

export async function simpanAbsensi(idJadwal: number, tanggal: string, entri: { idMurid: number; status: StatusPresensi }[]) {
  const { data } = await api.put<AbsensiSesi>(`/guru/absensi/${idJadwal}`, { tanggal, entri })
  return data
}

// ── Riwayat absensi ──

export type FormatEkspor = 'pdf' | 'xlsx'
export type FilterRiwayat = { dari: string; sampai: string; idKelas?: number }

export type SesiRiwayat = {
  idJadwal: number
  tanggal: string
  hari: Hari
  jamKeMulai: number
  jamKeSelesai: number
  jamMulai: string
  jamSelesai: string
  namaKelas: string
  namaMapel: string
  total: number
  hadir: number
  izin: number
  sakit: number
  alfa: number
  persenHadir: number | null
}

export type DaftarRiwayat = {
  data: SesiRiwayat[]
  total: number
  page: number
  limit: number
  opsiKelas: { id: number; nama: string }[]
}

export type DetailRiwayat = {
  sesi: Omit<SesiRiwayat, 'total' | 'hadir' | 'izin' | 'sakit' | 'alfa' | 'persenHadir'>
  rekap: { total: number; hadir: number; izin: number; sakit: number; alfa: number; persenHadir: number | null }
  murid: { idMurid: number; nis: string; nama: string; jenisKelamin: JenisKelamin | null; status: StatusPresensi }[]
}

export async function daftarRiwayat(filter: FilterRiwayat, page: number, limit: number) {
  const { data } = await api.get<DaftarRiwayat>('/guru/riwayat', { params: { ...filter, page, limit } })
  return data
}

export async function detailRiwayat(idJadwal: number, tanggal: string) {
  const { data } = await api.get<DetailRiwayat>(`/guru/riwayat/${idJadwal}/${tanggal}`)
  return data
}

export async function unduhRiwayat(filter: FilterRiwayat, format: FormatEkspor) {
  await unduhFile('/guru/riwayat/export', { ...filter, format }, `Riwayat-Absensi.${format}`)
}

export async function unduhPresensiSesi(idJadwal: number, tanggal: string, format: FormatEkspor) {
  await unduhFile(`/guru/riwayat/${idJadwal}/${tanggal}/export`, { format }, `Presensi-Sesi.${format}`)
}
