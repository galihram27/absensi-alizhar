import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { RingkasanBulan } from '@/services/portalOrangTuaService'

type PropsKartu = { judul: string; nilai: number; keterangan: string; warnaAngka: string; warnaTitik: string }

function KartuKpi({ judul, nilai, keterangan, warnaAngka, warnaTitik }: PropsKartu) {
  return (
    <section className="rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{judul}</p>
        <span className={cn('size-3 shrink-0 rounded-full', warnaTitik)} aria-hidden="true" />
      </div>
      <p className={cn('mt-1 text-2xl font-bold md:text-3xl', warnaAngka)}>{nilai} Hari</p>
      <p className="mt-1 text-xs text-muted-foreground">{keterangan}</p>
    </section>
  )
}

/**
 * Empat KPI bulan terpilih.
 * TODO(desain): mockup menghitung Hadir & persentase tanpa Hadir Terlambat; di sini Hadir Terlambat ikut dihitung hadir
 * sesuai PLAN.md §4 no. 7 (Pertanyaan Terbuka #4). Kartu Izin juga memuat Sakit karena mockup tidak punya kartu Sakit.
 */
export function KpiRiwayat({ ringkasan }: { ringkasan: RingkasanBulan | null }) {
  if (!ringkasan) {
    return (
      <div className="mb-6 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    )
  }

  const r = ringkasan
  const persen = r.persenHadir === null ? 'Belum ada hari efektif' : `${formatPersen(r.persenHadir)} dari ${r.hariEfektif} hari efektif`

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      <KartuKpi judul="Hadir" nilai={r.hadir + r.hadirTerlambat} keterangan={persen} warnaAngka="text-status-hadir-foreground" warnaTitik="bg-status-hadir" />
      <KartuKpi
        judul="Hadir Terlambat"
        nilai={r.hadirTerlambat}
        keterangan="Tercatat di gerbang piket"
        warnaAngka="text-status-terlambat-foreground"
        warnaTitik="bg-status-terlambat"
      />
      <KartuKpi
        judul="Izin & Sakit"
        nilai={r.izin + r.sakit}
        keterangan={`${r.izin} izin • ${r.sakit} sakit`}
        warnaAngka="text-status-izin-foreground"
        warnaTitik="bg-status-izin"
      />
      <KartuKpi judul="Tidak Hadir" nilai={r.alfa} keterangan="Tanpa keterangan pada rekap" warnaAngka="text-status-alfa-foreground" warnaTitik="bg-status-alfa" />
    </div>
  )
}
