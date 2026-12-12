import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export type WarnaIkon = 'hijau' | 'biru' | 'kuning' | 'oranye' | 'merah'

// Latar ikon memakai warna status yang dibuat sangat muda, agar ikon membantu tanpa membuat ramai.
const KELAS_IKON: Record<WarnaIkon, string> = {
  hijau: 'bg-status-hadir/10 text-status-hadir',
  biru: 'bg-status-sakit/10 text-status-sakit',
  kuning: 'bg-status-izin/12 text-status-izin',
  oranye: 'bg-status-terlambat/10 text-status-terlambat',
  merah: 'bg-status-alfa/10 text-status-alfa',
}

type Props = {
  label: string
  /** null = masih memuat (tampil skeleton). */
  nilai: string | null
  /** Pengganti angka besar, mis. badge status. Dipakai bila nilai bukan angka. */
  isi?: ReactNode
  keterangan?: string
  ikon: LucideIcon
  warna: WarnaIkon
}

/** Kartu angka ringkas: label di kiri atas, ikon berwarna lembut di kanan atas, angka besar di bawahnya. */
export function KartuStatistik({ label, nilai, isi, keterangan, ikon: Ikon, warna }: Props) {
  return (
    <div className="rounded-xl border border-border bg-card px-5 py-4.5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <span className={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-[10px]', KELAS_IKON[warna])}>
          <Ikon className="size-[18px]" />
        </span>
      </div>
      {nilai === null && <Skeleton className="mt-1 h-8 w-20" />}
      {nilai !== null && isi && <div className="flex min-h-[37px] items-center">{isi}</div>}
      {nilai !== null && !isi && (
        <p className="text-[30px] leading-[1.15] font-bold tracking-[-0.03em] tabular-nums">{nilai}</p>
      )}
      {keterangan && <p className="mt-0.5 truncate text-xs text-muted-foreground">{keterangan}</p>}
    </div>
  )
}
