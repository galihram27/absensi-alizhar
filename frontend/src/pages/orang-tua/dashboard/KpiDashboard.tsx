import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { BarChart3, CircleCheck, Clock } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen } from '@/lib/format'
import { namaBulan } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { DashboardOrangTua } from '@/services/portalOrangTuaService'
import { BadgeKehadiran, LABEL_STATUS_ORANG_TUA } from '../bersama/BadgeKehadiran'
import { LABEL_TINDAK_LANJUT, labelStatusHariIni, totalHadir } from './ringkasan'

type PropsKartu = {
  judul: string
  ikon: LucideIcon
  /** Kelas warna garis tepi, judul, dan lingkaran ikon. */
  warna: { tepi: string; judul: string; ikon: string; titik: string }
  nilai: ReactNode
  keterangan: string
}

function KartuKpi({ judul, ikon: Ikon, warna, nilai, keterangan }: PropsKartu) {
  return (
    <section className={cn('rounded-xl border-2 border-t-4 bg-card p-5 shadow-sm', warna.tepi)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cn('text-xs font-semibold tracking-wide uppercase', warna.judul)}>{judul}</p>
        <span className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-full', warna.ikon)}>
          <Ikon className="size-5" />
        </span>
      </div>
      <div className="-mt-2 flex items-center gap-2 text-2xl font-bold">{nilai}</div>
      <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <span className={cn('size-2 shrink-0 rounded-full', warna.titik)} aria-hidden="true" />
        {keterangan}
      </p>
    </section>
  )
}

const WARNA_HIJAU = { tepi: 'border-status-hadir/60', judul: 'text-foreground', ikon: 'bg-badge-aktif text-primary', titik: 'bg-status-hadir' }
const WARNA_KUNING = {
  tepi: 'border-accent-yellow',
  judul: 'text-status-izin-foreground',
  ikon: 'bg-badge-peringatan text-status-izin-foreground',
  titik: 'bg-accent-yellow',
}
const WARNA_BIRU = { tepi: 'border-accent-blue', judul: 'text-accent-blue', ikon: 'bg-badge-guru text-accent-blue', titik: 'bg-accent-blue' }

/** Tiga kartu KPI dashboard (desktop). */
export function KpiDashboard({ data }: { data: DashboardOrangTua | null }) {
  if (!data) {
    return (
      <div className="mb-6 hidden gap-4 lg:grid lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    )
  }

  const { hariIni, ringkasanBulan: r, keterlambatan } = data
  const persen = r.persenHadir === null ? 'Belum ada data' : `${formatPersen(r.persenHadir)} Hadir`
  const statusTindakLanjut = keterlambatan.tindakLanjut ? LABEL_TINDAK_LANJUT[keterlambatan.tindakLanjut] : 'Aman'

  return (
    <div className="mb-6 hidden gap-4 lg:grid lg:grid-cols-3">
      <KartuKpi
        judul="Status Kehadiran Hari Ini"
        ikon={CircleCheck}
        warna={WARNA_HIJAU}
        nilai={
          <>
            {labelStatusHariIni(hariIni)}
            {hariIni.statusHarian && hariIni.statusHarian !== 'HADIR' && <BadgeKehadiran status={hariIni.statusHarian} />}
          </>
        }
        keterangan={
          hariIni.hariSekolah ? `Hadir di ${hariIni.jumlahHadir} dari ${hariIni.jumlahSesi} jam pelajaran` : 'Hari ini bukan hari sekolah'
        }
      />
      <KartuKpi
        judul={`Ringkasan Bulan Ini (${namaBulan(data.bulan, 'short')})`}
        ikon={BarChart3}
        warna={WARNA_KUNING}
        nilai={persen}
        keterangan={`${totalHadir(r)} Hadir • ${r.izin} Izin • ${r.sakit} Sakit • ${r.alfa} ${LABEL_STATUS_ORANG_TUA.ALFA}`}
      />
      <KartuKpi
        judul="Catatan Keterlambatan"
        ikon={Clock}
        warna={WARNA_BIRU}
        nilai={`${keterlambatan.jumlahBulanIni} Kali`}
        keterangan={`Batas toleransi gerbang: ${keterlambatan.batasMasuk} WIB • ${statusTindakLanjut}`}
      />
    </div>
  )
}
