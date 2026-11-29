import { cn } from '@/lib/utils'

/** Badge status Aktif (hijau muda) / Nonaktif (abu). */
export function StatusBadge({ aktif, className }: { aktif: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        aktif ? 'bg-badge-aktif text-badge-aktif-foreground' : 'bg-badge-nonaktif text-badge-nonaktif-foreground',
        className,
      )}
    >
      {aktif ? 'Aktif' : 'Nonaktif'}
    </span>
  )
}
