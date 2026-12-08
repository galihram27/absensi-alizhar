import { Skeleton } from '@/components/ui/skeleton'
import { formatJamAtauRelatif } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Aktivitas } from '@/services/portalOrangTuaService'
import type { StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'

const WARNA_TITIK: Record<StatusKehadiran, string> = {
  HADIR: 'bg-status-hadir',
  HADIR_TERLAMBAT: 'bg-status-terlambat',
  IZIN: 'bg-status-izin',
  SAKIT: 'bg-status-sakit',
  ALFA: 'bg-status-alfa',
  MENUNGGU: 'bg-status-menunggu',
}

function warnaTitik(item: Aktivitas): string {
  if (item.status) return WARNA_TITIK[item.status]
  return 'bg-accent-blue'
}

/** Kartu "Notifikasi & Aktivitas Terbaru". */
export function AktivitasTerbaru({ data }: { data: Aktivitas[] | null }) {
  return (
    <section className="rounded-xl bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide uppercase">Notifikasi &amp; Aktivitas Terbaru</h2>
        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">Live</span>
      </div>
      <ul className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
        {!data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        {data?.length === 0 && <li className="rounded-xl bg-muted/60 p-4 text-center text-sm text-muted-foreground">Belum ada aktivitas.</li>}
        {data?.map((a) => (
          <li key={a.id} className="flex gap-3 rounded-xl border bg-muted/40 p-3">
            <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', warnaTitik(a))} aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary">{formatJamAtauRelatif(a.waktu)}</p>
              <p className="text-sm font-semibold">{a.judul}</p>
              <p className="line-clamp-2 text-xs text-muted-foreground">{a.keterangan}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
