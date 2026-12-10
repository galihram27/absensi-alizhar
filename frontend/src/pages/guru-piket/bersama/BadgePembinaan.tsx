import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { formatMenitDetik, sisaMs, statusDiLayar } from './pembinaan'

/** "● Pembinaan · 14:19" (kuning, hitung mundur) atau "● Selesai" (hijau). */
export function BadgePembinaan({ item, sekarang }: { item: ItemKeterlambatan; sekarang: Date }) {
  if (statusDiLayar(item, sekarang) !== 'SEDANG') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-badge-aktif px-2.5 py-0.5 text-xs font-medium text-badge-aktif-foreground">
        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
        Selesai
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-status-izin/12 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-status-izin-foreground">
      <span className="size-1.5 rounded-full bg-status-izin" aria-hidden="true" />
      Pembinaan · <span className="font-semibold tabular-nums">{formatMenitDetik(sisaMs(item, sekarang))}</span>
    </span>
  )
}
