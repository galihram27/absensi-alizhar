import type { StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'
import { cn } from '@/lib/utils'

const WARNA_TITIK: Record<StatusKehadiran, string> = {
  HADIR: 'bg-status-hadir',
  HADIR_TERLAMBAT: 'bg-status-terlambat',
  IZIN: 'bg-status-izin',
  SAKIT: 'bg-status-sakit',
  ALFA: 'bg-status-alfa',
  MENUNGGU: 'bg-status-menunggu',
}

const LABEL_TITIK: Record<StatusKehadiran, string> = {
  HADIR: 'Hadir',
  HADIR_TERLAMBAT: 'Terlambat',
  IZIN: 'Izin',
  SAKIT: 'Sakit',
  ALFA: 'Alfa',
  MENUNGGU: 'Belum diabsen',
}

/** Titik warna satu jam pelajaran; status null = belum berlangsung (lingkaran kosong). */
export function TitikStatus({ status, className }: { status: StatusKehadiran | null; className?: string }) {
  const label = status ? LABEL_TITIK[status] : 'Belum berlangsung'
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn('inline-block size-2.5 rounded-full', status ? WARNA_TITIK[status] : 'border border-muted-foreground/40', className)}
    />
  )
}

const URUTAN: StatusKehadiran[] = ['HADIR', 'HADIR_TERLAMBAT', 'IZIN', 'SAKIT', 'ALFA', 'MENUNGGU']

/** Keterangan warna titik. "Belum berlangsung" hanya perlu di tab Minggu ini. */
export function LegendaStatus({ tampilkanBelumBerlangsung = false, className }: { tampilkanBelumBerlangsung?: boolean; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground', className)}>
      {URUTAN.map((status) => (
        <span key={status} className="inline-flex items-center gap-1.5">
          <TitikStatus status={status} className="size-2" />
          {LABEL_TITIK[status]}
        </span>
      ))}
      {tampilkanBelumBerlangsung && (
        <span className="inline-flex items-center gap-1.5">
          <TitikStatus status={null} className="size-2" />
          Belum berlangsung
        </span>
      )}
    </div>
  )
}
