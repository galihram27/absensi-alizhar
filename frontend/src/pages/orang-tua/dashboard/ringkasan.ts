import type { PresensiHarian, RingkasanBulan } from '@/services/portalOrangTuaService'
import { LABEL_STATUS_ORANG_TUA } from '../bersama/BadgeKehadiran'

export const LABEL_TINDAK_LANJUT = { ARAHAN_BK: 'Arahan BK', PANGGILAN_ORTU: 'Panggilan Orang Tua' } as const

/** Hadir di kelas = Hadir + Hadir Terlambat (sama dengan dasar persentase, PLAN.md §4 no. 7). */
export function totalHadir(r: RingkasanBulan): number {
  return r.hadir + r.hadirTerlambat
}

/** Teks besar status hari ini: status harian, "Menunggu" bila belum ada presensi, "Libur" di luar hari sekolah. */
export function labelStatusHariIni(hari: PresensiHarian): string {
  if (hari.statusHarian) return LABEL_STATUS_ORANG_TUA[hari.statusHarian]
  if (!hari.hariSekolah) return 'Libur'
  return 'Menunggu'
}
