import { cn } from '@/lib/utils'

export type StatusKehadiran = 'HADIR' | 'HADIR_TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALFA' | 'MENUNGGU'

const TAMPILAN: Record<StatusKehadiran, { label: string; latar: string; titik: string }> = {
  HADIR: { label: 'Hadir', latar: 'bg-status-hadir/10 text-status-hadir-foreground', titik: 'bg-status-hadir' },
  HADIR_TERLAMBAT: { label: 'Hadir Terlambat', latar: 'bg-status-terlambat/10 text-status-terlambat-foreground', titik: 'bg-status-terlambat' },
  IZIN: { label: 'Izin', latar: 'bg-status-izin/15 text-status-izin-foreground', titik: 'bg-status-izin' },
  SAKIT: { label: 'Sakit', latar: 'bg-status-sakit/15 text-status-sakit-foreground', titik: 'bg-status-sakit' },
  ALFA: { label: 'Alfa', latar: 'bg-status-alfa/10 text-status-alfa-foreground', titik: 'bg-status-alfa' },
  MENUNGGU: { label: 'Menunggu', latar: 'bg-status-menunggu/15 text-status-menunggu-foreground', titik: 'bg-status-menunggu' },
}

/** Badge status kehadiran untuk semua portal (warna dari token `status-*`). */
export function StatusKehadiranBadge({ status, label, className }: { status: StatusKehadiran; label?: string; className?: string }) {
  const tampilan = TAMPILAN[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium', tampilan.latar, className)}>
      <span className={cn('size-1.5 rounded-full', tampilan.titik)} aria-hidden="true" />
      {label ?? tampilan.label}
    </span>
  )
}
