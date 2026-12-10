import type { RingkasanBulan } from '@/services/portalOrangTuaService'

export const LABEL_TINDAK_LANJUT = { ARAHAN_BK: 'Arahan BK', PANGGILAN_ORTU: 'Panggilan Orang Tua' } as const

/** Hadir di kelas = Hadir + Hadir Terlambat (sama dengan dasar persentase, PLAN.md §4 no. 7). */
export function totalHadir(r: RingkasanBulan): number {
  return r.hadir + r.hadirTerlambat
}
