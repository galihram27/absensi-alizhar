import { CircleCheck, ClipboardList, Clock, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { RiwayatPiket } from '@/services/guruPiketService'

type Props = { data: RiwayatPiket | null; namaBulanPendek: string }

/** Empat KPI bulan terpilih. */
export function KpiRiwayat({ data, namaBulanPendek }: Props) {
  const r = data?.ringkasan
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        label={`Total Catatan (${namaBulanPendek})`}
        nilai={r && `${r.totalCatatan} Catatan`}
        keterangan={r && `Dari ${r.jumlahSiswa} siswa jenjang SMP`}
        ikon={ClipboardList}
        garis="border-accent-green"
        warnaLabel="text-primary"
        warna="text-foreground"
        warnaIkon="bg-badge-aktif text-badge-aktif-foreground"
      />
      <Kpi
        label={data ? `Sedang Pembinaan (${data.durasiPembinaanMenit} Mnt)` : 'Sedang Pembinaan'}
        nilai={r && `${r.sedangPembinaan} Siswa`}
        keterangan="Timer baca buku perpus aktif"
        ikon={Clock}
        garis="border-status-terlambat"
        warnaLabel="text-status-terlambat-foreground"
        warna="text-status-terlambat-foreground"
        warnaIkon="bg-badge-peringatan text-badge-peringatan-foreground"
      />
      <Kpi
        label="Pembinaan Selesai"
        nilai={r && `${r.pembinaanSelesai} Catatan`}
        keterangan={data ? `Tuntas pembinaan ${data.durasiPembinaanMenit} menit` : ''}
        ikon={CircleCheck}
        garis="border-accent-blue"
        warnaLabel="text-badge-guru-foreground"
        warna="text-foreground"
        warnaIkon="bg-badge-guru text-badge-guru-foreground"
      />
      <Kpi
        label="Perlu Tindak Lanjut BK / Ortu"
        nilai={r && `${r.perluTindakLanjut} Siswa`}
        keterangan={data ? `Akumulasi ≥ ${data.ambang.arahanBk}× terlambat` : ''}
        ikon={TriangleAlert}
        garis="border-accent-red"
        warnaLabel="text-destructive"
        warna="text-destructive"
        warnaIkon="bg-badge-bahaya text-badge-bahaya-foreground"
      />
    </div>
  )
}

type PropsKpi = {
  label: string
  nilai: string | undefined
  keterangan: string | undefined
  ikon: LucideIcon
  garis: string
  warnaLabel: string
  warna: string
  warnaIkon: string
}

function Kpi({ label, nilai, keterangan, ikon: Ikon, garis, warnaLabel, warna, warnaIkon }: PropsKpi) {
  return (
    <section className={cn('rounded-xl border-2 bg-card p-4 shadow-sm', garis)}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-[11px] font-semibold tracking-wide uppercase', warnaLabel)}>{label}</p>
        <span className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-full', warnaIkon)}>
          <Ikon className="size-4" />
        </span>
      </div>
      {nilai === undefined ? <Skeleton className="mt-2 h-8 w-28" /> : <p className={cn('mt-1 text-2xl font-bold', warna)}>{nilai}</p>}
      <p className="mt-1 text-xs text-muted-foreground">{keterangan}</p>
    </section>
  )
}
