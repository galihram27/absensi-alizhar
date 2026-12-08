import type { ItemKeterlambatan, StatusPembinaan } from '@/services/guruPiketService'

/**
 * Status pembinaan di layar. Server menghitung status saat data dimuat; di antara dua muat ulang,
 * pembinaan yang hitung mundurnya habis langsung dianggap selesai otomatis (tanpa menunggu server).
 */
export function statusDiLayar(item: ItemKeterlambatan, sekarang: Date): StatusPembinaan {
  if (item.statusPembinaan !== 'SEDANG') return item.statusPembinaan
  return sisaMs(item, sekarang) > 0 ? 'SEDANG' : 'SELESAI_OTOMATIS'
}

export function sisaMs(item: ItemKeterlambatan, sekarang: Date): number {
  return Math.max(0, Date.parse(item.pembinaanBerakhir) - sekarang.getTime())
}

/** Persentase waktu pembinaan yang sudah berjalan (0–100). */
export function persenBerjalan(item: ItemKeterlambatan, sekarang: Date): number {
  const total = Date.parse(item.pembinaanBerakhir) - Date.parse(item.pembinaanMulai)
  const berjalan = total - sisaMs(item, sekarang)
  return Math.min(100, Math.round((berjalan / total) * 100))
}

/** 754_000 → "12:34" */
export function formatMenitDetik(ms: number): string {
  const totalDetik = Math.ceil(ms / 1000)
  const menit = Math.floor(totalDetik / 60)
  const detik = totalDetik % 60
  return `${String(menit).padStart(2, '0')}:${String(detik).padStart(2, '0')}`
}
