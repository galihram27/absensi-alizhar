import { api } from '@/lib/api'

export type Notifikasi = {
  id: number
  jenis: 'TERLAMBAT' | 'ALFA' | 'IZIN' | 'SAKIT' | 'PENGAJUAN_IZIN_BARU' | 'IZIN_DISETUJUI' | 'IZIN_DITOLAK'
  judul: string
  pesan: string
  tautan: string | null
  waktu: string
  sudahDibaca: boolean
}

export async function daftar(limit = 10) {
  const { data } = await api.get<{ data: Notifikasi[]; jumlahBelumDibaca: number }>('/notifikasi', {
    params: { limit },
  })
  return data
}

export async function tandaiDibaca(id: number) {
  await api.patch(`/notifikasi/${id}/baca`)
}

export async function tandaiSemuaDibaca() {
  await api.patch('/notifikasi/baca-semua')
}
