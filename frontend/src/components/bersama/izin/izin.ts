import { formatTanggalSingkat } from '@/lib/tanggal'
import type { JenisIzin, PengajuanIzin, StatusPengajuan } from '@/services/izinService'

export const LABEL_JENIS_IZIN: Record<JenisIzin, string> = {
  SAKIT: 'Sakit',
  IZIN_KELUARGA: 'Izin Keluarga',
  DISPENSASI: 'Dispensasi',
}

export const LABEL_STATUS_IZIN: Record<StatusPengajuan, string> = {
  MENUNGGU: 'Menunggu Verifikasi',
  DISETUJUI: 'Disetujui',
  DITOLAK: 'Ditolak',
}

/** "17 Nov 2026" atau "17 Nov 2026 – 19 Nov 2026". */
export function periodeIzin(p: Pick<PengajuanIzin, 'tanggalMulai' | 'tanggalSelesai'>): string {
  const mulai = formatTanggalSingkat(p.tanggalMulai)
  if (p.tanggalMulai === p.tanggalSelesai) return mulai
  return `${mulai} – ${formatTanggalSingkat(p.tanggalSelesai)}`
}

/** "418 KB" / "1,2 MB" */
export function formatUkuranFile(byte: number): string {
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024)).toLocaleString('id-ID')} KB`
  return `${(byte / (1024 * 1024)).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`
}
