import { cn } from '@/lib/utils'

/** Badge status Aktif (hijau muda) / Nonaktif (abu), dengan titik warna di depan teks. */
export function StatusBadge({ aktif, className }: { aktif: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        aktif ? 'bg-badge-aktif text-badge-aktif-foreground' : 'bg-badge-nonaktif text-badge-nonaktif-foreground',
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {aktif ? 'Aktif' : 'Nonaktif'}
    </span>
  )
}
