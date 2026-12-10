import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatJamAtauRelatif } from '@/lib/format'
import type { Aktivitas } from '@/services/portalOrangTuaService'

const JUMLAH_DITAMPILKAN = 5

/** Kartu "Notifikasi": aktivitas presensi & pemberitahuan terbaru untuk anak terpilih. */
export function KartuNotifikasi({ data, className }: { data: Aktivitas[] | null; className?: string }) {
  return (
    <Kartu tanpaPadding className={className}>
      <KepalaKartu judul="Notifikasi" />
      <ul className="divide-y divide-border">
        {!data &&
          [0, 1, 2].map((i) => (
            <li key={i} className="px-5 py-3.5">
              <Skeleton className="h-9" />
            </li>
          ))}
        {data?.length === 0 && <li className="px-5 py-10 text-center text-sm text-muted-foreground">Belum ada notifikasi.</li>}
        {data?.slice(0, JUMLAH_DITAMPILKAN).map((a) => (
          <li key={a.id} className="px-5 py-3.5">
            <p className="text-sm">{a.judul}</p>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {formatJamAtauRelatif(a.waktu)} · {a.keterangan}
            </p>
          </li>
        ))}
      </ul>
    </Kartu>
  )
}
