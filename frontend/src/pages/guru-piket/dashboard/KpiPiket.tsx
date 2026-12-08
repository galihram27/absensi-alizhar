import { BookOpen, Clock } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type Props = { terlambatHariIni: number | null; sedangPembinaan: number | null; batasMasuk: string; durasiMenit: number }

/** Dua KPI bergaris tepi penuh: Terlambat Hari Ini (merah) & Sedang Pembinaan (ungu). `null` = memuat. */
export function KpiPiket({ terlambatHariIni, sedangPembinaan, batasMasuk, durasiMenit }: Props) {
  return (
    <div className="mb-6 grid gap-5 md:grid-cols-2">
      <KartuKpiPiket
        eyebrow="Pelanggaran Jam Masuk"
        judul="Terlambat Hari Ini"
        nilai={terlambatHariIni}
        keterangan={`Batas toleransi masuk: ${batasMasuk} WIB`}
        ikon={Clock}
        warnaGaris="border-accent-red"
        warnaTeks="text-destructive"
        warnaEyebrow="text-destructive"
        warnaIkon="bg-badge-bahaya text-badge-bahaya-foreground"
        warnaTitik="bg-accent-red"
      />
      <KartuKpiPiket
        eyebrow="Pembinaan Perpustakaan"
        judul={`Sedang Pembinaan (${durasiMenit} Mnt)`}
        nilai={sedangPembinaan}
        keterangan={`Otomatis selesai setelah ${durasiMenit} menit`}
        ikon={BookOpen}
        warnaGaris="border-accent-purple"
        warnaTeks="text-foreground"
        warnaEyebrow="text-badge-admin-foreground"
        warnaIkon="bg-badge-admin text-badge-admin-foreground"
        warnaTitik="bg-accent-purple"
      />
    </div>
  )
}

type PropsKartu = {
  eyebrow: string
  judul: string
  nilai: number | null
  keterangan: string
  ikon: LucideIcon
  warnaGaris: string
  warnaTeks: string
  warnaEyebrow: string
  warnaIkon: string
  warnaTitik: string
}

function KartuKpiPiket({ eyebrow, judul, nilai, keterangan, ikon: Ikon, warnaGaris, warnaTeks, warnaEyebrow, warnaIkon, warnaTitik }: PropsKartu) {
  return (
    <section className={cn('rounded-xl border-2 border-t-4 bg-card p-5 shadow-sm', warnaGaris)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={cn('text-[11px] font-semibold tracking-wide uppercase', warnaEyebrow)}>
            {eyebrow}
          </p>
          <p className="text-sm font-medium">{judul}</p>
        </div>
        <span className={cn('inline-flex size-10 items-center justify-center rounded-full', warnaIkon)}>
          <Ikon className="size-5" />
        </span>
      </div>
      {nilai === null ? (
        <Skeleton className="mt-3 h-9 w-28" />
      ) : (
        <p className={cn('mt-2 text-3xl font-bold', warnaTeks)}>{nilai.toLocaleString('id-ID')} Siswa</p>
      )}
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span className={cn('size-2 rounded-full', warnaTitik)} aria-hidden="true" />
        {keterangan}
      </p>
    </section>
  )
}
