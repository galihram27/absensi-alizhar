import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { formatMenitDetik, sisaMs, statusDiLayar } from './pembinaan'

type Props = {
  item: ItemKeterlambatan
  sekarang: Date
  /** null = tombol Selesai disembunyikan (bukan hari piket). */
  onSelesai: ((item: ItemKeterlambatan) => void) | null
  sedangMenyelesaikan: boolean
}

/** Bagian kanan item antrean: hitung mundur + tombol "Selesai", atau "Pembinaan Selesai" + keterangannya. */
export function AksiPembinaan({ item, sekarang, onSelesai, sedangMenyelesaikan }: Props) {
  const status = statusDiLayar(item, sekarang)

  if (status !== 'SEDANG') {
    return (
      <div className="flex flex-col items-end gap-1">
        <span className="rounded-md bg-badge-aktif px-2.5 py-1 text-xs font-medium text-badge-aktif-foreground">Pembinaan Selesai</span>
        <span className="text-xs text-muted-foreground">{status === 'SELESAI_MANUAL' ? 'Disubmit piket' : 'Otomatis 00:00'}</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-badge-peringatan px-2 py-1 text-sm font-bold text-badge-peringatan-foreground tabular-nums">
          {formatMenitDetik(sisaMs(item, sekarang))}
        </span>
        <span className="rounded-md bg-badge-admin px-2 py-1 text-xs font-medium text-badge-admin-foreground">Pembinaan</span>
      </div>
      {onSelesai && (
        <button
          type="button"
          onClick={() => onSelesai(item)}
          disabled={sedangMenyelesaikan}
          className={cn(
            'inline-flex h-7 min-w-28 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90',
            'disabled:opacity-60',
          )}
        >
          {sedangMenyelesaikan && <Loader2 className="size-3 animate-spin" />}
          Selesai
        </button>
      )}
    </div>
  )
}
