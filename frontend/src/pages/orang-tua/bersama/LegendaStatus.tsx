import { cn } from '@/lib/utils'

const LEGENDA = [
  { label: 'Hadir', titik: 'bg-status-hadir' },
  { label: 'Izin', titik: 'bg-status-izin' },
  { label: 'Sakit', titik: 'bg-status-sakit' },
  { label: 'Tidak Hadir', titik: 'bg-status-alfa' },
  { label: 'Hadir Terlambat', titik: 'bg-status-terlambat' },
]

/** Baris "Keterangan warna status" (titik warna + label). */
export function LegendaStatus({ judul, className }: { judul?: string; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 text-xs', className)}>
      {judul && <span className="font-semibold tracking-wide text-muted-foreground uppercase">{judul}</span>}
      {LEGENDA.map((l) => (
        <span key={l.label} className="inline-flex items-center gap-1.5 font-medium">
          <span className={cn('size-2.5 rounded-full', l.titik)} aria-hidden="true" />
          {l.label}
        </span>
      ))}
    </div>
  )
}
