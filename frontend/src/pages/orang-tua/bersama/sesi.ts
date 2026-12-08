import { formatJam } from '@/lib/format'
import type { SesiPresensi } from '@/services/portalOrangTuaService'

/** "Jam ke-1" atau "Jam ke-1–2" untuk sesi dua jam pelajaran. */
export function labelJamKe(sesi: Pick<SesiPresensi, 'jamKeMulai' | 'jamKeSelesai'>): string {
  if (sesi.jamKeMulai === sesi.jamKeSelesai) return `Jam ke-${sesi.jamKeMulai}`
  return `Jam ke-${sesi.jamKeMulai}–${sesi.jamKeSelesai}`
}

/** Keterangan waktu input: "Dicatat 07:18 WIB", "Jadwal berikutnya", atau "Belum diinput guru". */
export function keteranganInput(sesi: SesiPresensi): string {
  if (sesi.waktuInput) return `Dicatat ${formatJam(sesi.waktuInput)} WIB`
  if (!sesi.sudahDimulai) return 'Jadwal berikutnya'
  return 'Belum diinput guru'
}
