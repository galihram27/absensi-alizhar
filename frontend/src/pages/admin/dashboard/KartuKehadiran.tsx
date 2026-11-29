import { JudulKartu, Kartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { DashboardAdmin, StatusPersen } from '@/services/dashboardAdminService'

type Jenjang = DashboardAdmin['kehadiranPerJenjang'][number]

const TAMPILAN_STATUS: Record<StatusPersen, { label: string; chip: string; bar: string }> = {
  OPTIMAL: { label: 'Optimal', chip: 'bg-badge-aktif text-badge-aktif-foreground', bar: 'bg-primary' },
  PERLU_PERHATIAN: {
    label: 'Perlu Perhatian',
    chip: 'bg-badge-peringatan text-badge-peringatan-foreground',
    bar: 'bg-accent-yellow',
  },
  RENDAH: { label: 'Rendah', chip: 'bg-badge-bahaya text-badge-bahaya-foreground', bar: 'bg-status-alfa' },
  BELUM_ADA_DATA: { label: 'Belum ada data', chip: 'bg-badge-nonaktif text-badge-nonaktif-foreground', bar: 'bg-transparent' },
}

/** Kartu "Ringkasan Kehadiran Per Jenjang". `daftar` null = masih memuat. */
export function KartuKehadiran({ daftar }: { daftar: Jenjang[] | null }) {
  const belumAdaPresensi = daftar !== null && daftar.every((j) => j.persenHadir === null)

  return (
    <Kartu>
      <JudulKartu
        judul="Ringkasan Kehadiran Per Jenjang"
        subjudul="Pemantauan langsung presensi hari ini per tingkat kelas"
        kanan={
          <span className="rounded-full bg-badge-aktif px-3 py-1 text-xs font-medium text-badge-aktif-foreground">Live Update</span>
        }
      />

      <div className="space-y-3">
        {daftar === null
          ? [7, 8, 9].map((tingkat) => <Skeleton key={tingkat} className="h-[4.5rem] rounded-xl" />)
          : daftar.map((jenjang) => <BarisJenjang key={jenjang.tingkat} jenjang={jenjang} />)}
      </div>

      {belumAdaPresensi && <p className="mt-3 text-xs text-muted-foreground">Belum ada presensi yang tercatat hari ini.</p>}
    </Kartu>
  )
}

function BarisJenjang({ jenjang }: { jenjang: Jenjang }) {
  const tampilan = TAMPILAN_STATUS[jenjang.status]
  const persen = jenjang.persenHadir
  const teksPersen = persen === null ? '–' : `${formatPersen(persen)} Hadir`

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl bg-muted px-4 py-3.5">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-card text-lg font-semibold text-primary">
        {jenjang.tingkat}
      </span>

      <div className="min-w-36 flex-1">
        <p className="font-semibold">
          Kelas {jenjang.tingkat} ({jenjang.jumlahKelas} Kelas)
        </p>
        <p className="text-xs text-muted-foreground">{jenjang.jumlahSiswa.toLocaleString('id-ID')} Siswa Terdaftar</p>
      </div>

      <div className="w-full sm:w-64">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
          <span className="font-medium">{teksPersen}</span>
          <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', tampilan.chip)}>{tampilan.label}</span>
        </div>
        <div
          role="progressbar"
          aria-label={`Kehadiran kelas ${jenjang.tingkat}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={persen ?? 0}
          className="h-2 overflow-hidden rounded-full bg-card"
        >
          <div className={cn('h-full rounded-full', tampilan.bar)} style={{ width: `${persen ?? 0}%` }} />
        </div>
      </div>
    </div>
  )
}
