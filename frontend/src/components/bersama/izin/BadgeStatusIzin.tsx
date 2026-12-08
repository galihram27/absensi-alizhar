import { cn } from '@/lib/utils'
import type { StatusPengajuan } from '@/services/izinService'
import { LABEL_STATUS_IZIN } from './izin'

const WARNA: Record<StatusPengajuan, { latar: string; titik: string }> = {
  MENUNGGU: { latar: 'bg-badge-peringatan text-badge-peringatan-foreground', titik: 'bg-status-terlambat' },
  DISETUJUI: { latar: 'bg-badge-aktif text-badge-aktif-foreground', titik: 'bg-status-hadir' },
  DITOLAK: { latar: 'bg-badge-bahaya text-badge-bahaya-foreground', titik: 'bg-status-alfa' },
}

export function BadgeStatusIzin({ status, className }: { status: StatusPengajuan; className?: string }) {
  const warna = WARNA[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', warna.latar, className)}>
      <span className={cn('size-1.5 rounded-full', warna.titik)} aria-hidden="true" />
      {LABEL_STATUS_IZIN[status]}
    </span>
  )
}
