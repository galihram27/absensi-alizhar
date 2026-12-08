import { cn } from '@/lib/utils'
import type { TindakLanjut } from '@/services/guruPiketService'

/** "Telat 3×": merah bila sudah perlu panggilan ortu, kuning bila arahan BK, abu bila belum. */
export function ChipTelat({ jumlah, tindakLanjut }: { jumlah: number; tindakLanjut: TindakLanjut | null }) {
  return (
    <span
      className={cn(
        'inline-flex rounded px-1.5 py-0.5 text-xs font-medium',
        tindakLanjut === 'PANGGILAN_ORTU' && 'bg-badge-bahaya text-badge-bahaya-foreground',
        tindakLanjut === 'ARAHAN_BK' && 'bg-badge-peringatan text-badge-peringatan-foreground',
        tindakLanjut === null && 'bg-muted text-muted-foreground',
      )}
    >
      Telat {jumlah}×
    </span>
  )
}

const LABEL_TINDAK_LANJUT: Record<TindakLanjut, string> = { ARAHAN_BK: 'Diarahkan ke BK', PANGGILAN_ORTU: 'Panggilan Orang Tua' }

export function ChipTindakLanjut({ tindakLanjut }: { tindakLanjut: TindakLanjut | null }) {
  if (!tindakLanjut) return null
  return (
    <span
      className={cn(
        'inline-flex rounded border px-1.5 py-0.5 text-xs font-medium',
        tindakLanjut === 'PANGGILAN_ORTU'
          ? 'border-status-alfa/30 bg-badge-bahaya text-badge-bahaya-foreground'
          : 'border-status-sakit/40 bg-badge-peringatan text-badge-peringatan-foreground',
      )}
    >
      {LABEL_TINDAK_LANJUT[tindakLanjut]}
    </span>
  )
}

/** Kotak nama kelas kecil, mis. "7A". */
export function ChipKelas({ kelas }: { kelas: string }) {
  return <span className="inline-flex rounded border bg-card px-1.5 py-0.5 text-xs font-medium">{kelas}</span>
}
