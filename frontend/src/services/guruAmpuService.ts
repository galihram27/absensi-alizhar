import { api } from '@/lib/api'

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
