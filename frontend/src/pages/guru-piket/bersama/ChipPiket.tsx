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

const LABEL_TINDAK_LANJUT: Record<TindakLanjut, string> = { ARAHAN_BK: 'Arahan BK', PANGGILAN_ORTU: 'Panggilan orang tua' }

/** Chip bergaris tepi: kuning untuk arahan BK, merah untuk panggilan orang tua. */
export function ChipTindakLanjut({ tindakLanjut }: { tindakLanjut: TindakLanjut | null }) {
  if (!tindakLanjut) return null
  return (
    <span
      className={cn(
        'inline-flex rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        tindakLanjut === 'PANGGILAN_ORTU' ? 'border-status-alfa/40 text-status-alfa' : 'border-status-izin/50 text-status-izin',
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
