import { api } from '@/lib/api'

export type StatusPersen = 'OPTIMAL' | 'PERLU_PERHATIAN' | 'RENDAH' | 'BELUM_ADA_DATA'

export type JenisAktivitas =
  | 'LOGIN'
  | 'SINKRONISASI'
  | 'PEMETAAN_ORANG_TUA'
  | 'BUAT_AKUN'
  | 'UBAH_AKUN'
  | 'RESET_PASSWORD'
  | 'HAPUS_AKUN'
  | 'KELOLA_ORANG_TUA'
  | 'SUBMIT_ABSENSI'
  | 'CATAT_KETERLAMBATAN'
  | 'AJUKAN_IZIN'
  | 'VERIFIKASI_IZIN'

export type DashboardAdmin = {
  tanggal: string
  kehadiranPerJenjang: {
    tingkat: number
    jumlahKelas: number
    jumlahSiswa: number
    jumlahTercatat: number
    persenHadir: number | null
    status: StatusPersen
  }[]
  aktivitasTerbaru: { id: number; jenis: JenisAktivitas; deskripsi: string; waktu: string; pelaku: string | null }[]
  sinkronisasiTerakhir: { waktu: string; status: 'BERJALAN' | 'SUKSES' | 'GAGAL'; pesan: string | null } | null
}

export async function ambilDashboard() {
  const { data } = await api.get<DashboardAdmin>('/admin/dashboard')
  return data
}
