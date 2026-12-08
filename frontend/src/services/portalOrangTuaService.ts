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

export type KehadiranAnak = PresensiHarian & { murid: Anak; batasMasuk: string; durasiPembinaanMenit: number }

export type HariRiwayat = { tanggal: string; status: StatusKehadiran; jamTiba: string | null; ringkasanJam: string }

export type RiwayatAnak = { murid: Anak; bulan: string; ringkasan: RingkasanBulan; hari: HariRiwayat[] }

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

export async function ambilKehadiran(idMurid: number, tanggal: string) {
  const { data } = await api.get<KehadiranAnak>(`/orang-tua/anak/${idMurid}/kehadiran`, { params: { tanggal } })
  return data
}

export async function ambilRiwayat(idMurid: number, bulan: string) {
  const { data } = await api.get<RiwayatAnak>(`/orang-tua/anak/${idMurid}/riwayat`, { params: { bulan } })
  return data
}

export async function ambilRincianHarian(idMurid: number, tanggal: string) {
  const { data } = await api.get<PresensiHarian>(`/orang-tua/anak/${idMurid}/riwayat/${tanggal}`)
  return data
}

export async function ambilAktivitas(idMurid: number) {
  const { data } = await api.get<Aktivitas[]>('/orang-tua/aktivitas', { params: { idMurid } })
  return data
}
