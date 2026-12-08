import { api } from '@/lib/api'

// API pengajuan izin: orang tua (/orang-tua/izin), wali kelas (/guru/izin), admin (/admin/izin).

export type JenisIzin = 'SAKIT' | 'IZIN_KELUARGA' | 'DISPENSASI'
export type StatusPengajuan = 'MENUNGGU' | 'DISETUJUI' | 'DITOLAK'

export type PengajuanIzin = {
  id: number
  jenis: JenisIzin
  /** "2026-11-17" */
  tanggalMulai: string
  tanggalSelesai: string
  jumlahHari: number
  alasan: string
  status: StatusPengajuan
  /** ISO */
  diajukanPada: string
  murid: { id: number; nis: string; nama: string; kelas: string }
  orangTua: string
  waliKelas: string | null
  lampiran: { nama: string; mime: string | null; ukuran: number | null } | null
  verifikasi: { oleh: string | null; pada: string; catatan: string | null } | null
}

export type Regulasi = { maksHariSakitTanpaLampiran: number; maksHariMundur: number; kontakPosPiket: string | null }

export type DaftarIzinAnak = { pengajuan: PengajuanIzin[]; regulasi: Regulasi }

export type JumlahPerStatus = Record<StatusPengajuan, number>

export type HalamanPengajuan<T> = { perStatus: JumlahPerStatus; data: T[]; total: number; page: number; limit: number }

export type DaftarIzinWali = HalamanPengajuan<PengajuanIzin> & { kelas: string[] }

export type PengajuanIzinAdmin = PengajuanIzin & { bisaDiverifikasi: boolean }

export type DaftarIzinAdmin = HalamanPengajuan<PengajuanIzinAdmin> & { opsiKelas: { id: number; nama: string }[] }

export type InputVerifikasi = { status: 'DISETUJUI' | 'DITOLAK'; catatan?: string }

/** Jam pelajaran yang sudah tersimpan Alfa dalam periode izin yang baru disetujui. */
export type PeringatanAlfa = { tanggal: string; jam: string; mapel: string }

export type HasilVerifikasi = { pengajuan: PengajuanIzin; peringatanAlfa: PeringatanAlfa[] }

export type InputPengajuan = {
  idMurid: number
  jenis: JenisIzin
  tanggalMulai: string
  tanggalSelesai: string
  alasan: string
  lampiran: File | null
}

export async function daftarIzinAnak(idMurid: number) {
  const { data } = await api.get<DaftarIzinAnak>('/orang-tua/izin', { params: { idMurid } })
  return data
}

export async function ajukanIzin(input: InputPengajuan) {
  const form = new FormData()
  form.append('idMurid', String(input.idMurid))
  form.append('jenis', input.jenis)
  form.append('tanggalMulai', input.tanggalMulai)
  form.append('tanggalSelesai', input.tanggalSelesai)
  form.append('alasan', input.alasan)
  if (input.lampiran) form.append('lampiran', input.lampiran)
  // Header bawaan instance api adalah JSON; untuk FormData browser yang mengisi boundary multipart.
  const { data } = await api.post<PengajuanIzin>('/orang-tua/izin', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  return data
}

export async function daftarIzinWali(status: StatusPengajuan | undefined, page: number, limit: number) {
  const { data } = await api.get<DaftarIzinWali>('/guru/izin', { params: { status, page, limit } })
  return data
}

export async function verifikasiIzinWali(id: number, input: InputVerifikasi) {
  const { data } = await api.patch<HasilVerifikasi>(`/guru/izin/${id}`, input)
  return data
}

export type FilterIzinAdmin = { status?: StatusPengajuan; search?: string; idKelas?: number }

export async function daftarIzinAdmin(filter: FilterIzinAdmin, page: number, limit: number) {
  const { data } = await api.get<DaftarIzinAdmin>('/admin/izin', { params: { ...filter, page, limit } })
  return data
}

export async function verifikasiIzinAdmin(id: number, input: InputVerifikasi) {
  const { data } = await api.patch<HasilVerifikasi>(`/admin/izin/${id}`, input)
  return data
}

/** Lampiran dibuka di tab baru; cookie login ikut terkirim karena alamatnya satu domain dengan aplikasi. */
export function alamatLampiran(idPengajuan: number) {
  return `/api/izin/${idPengajuan}/lampiran`
}
