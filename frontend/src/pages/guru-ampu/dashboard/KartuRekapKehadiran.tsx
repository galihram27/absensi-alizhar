import { JudulKartu, Kartu } from '@/components/bersama/Kartu'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen, LABEL_HARI } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { RekapPekan } from '@/services/guruAmpuService'

type Props = {
  /** null = masih memuat. */
  rekap: RekapPekan | null
  /** Tanggal hari ini (YYYY-MM-DD) untuk menebalkan batang hari ini. */
  hariIni: string
  mapel: string[]
}

/** Kartu "Rekapitulasi Kehadiran": persen hadir pekan ini + grafik batang Senin–Jumat (tanpa library chart). */
export function KartuRekapKehadiran({ rekap, hariIni, mapel }: Props) {
  const subjudul = mapel.length > 0 ? `Mapel ${mapel.join(' & ')} • Pekan Ini` : 'Pekan Ini'

  return (
    <Kartu className="h-fit">
      <JudulKartu
        judul="Rekapitulasi Kehadiran"
        subjudul={subjudul}
        kanan={
          rekap?.persenHadir != null && (
            <span className="rounded-full bg-badge-aktif px-2.5 py-0.5 text-xs font-semibold text-badge-aktif-foreground">
              {formatPersen(rekap.persenHadir)}
            </span>
          )
        }
      />

      {rekap === null ? <Skeleton className="h-56 rounded-xl" /> : <IsiRekap rekap={rekap} hariIni={hariIni} />}
    </Kartu>
  )
}

function IsiRekap({ rekap, hariIni }: { rekap: RekapPekan; hariIni: string }) {
  return (
    <>
      <div className="flex h-32 items-end gap-3 border-b pb-2" role="img" aria-label="Grafik persentase hadir Senin sampai Jumat pekan ini">
        {rekap.perHari.map((h) => (
          <BatangHari key={h.hari} persen={h.persenHadir} adalahHariIni={h.tanggal === hariIni} />
        ))}
      </div>
      <div className="mt-2 flex gap-3">
        {rekap.perHari.map((h) => (
          <span key={h.hari} className={cn('flex-1 text-center text-xs text-muted-foreground', h.tanggal === hariIni && 'font-semibold text-foreground')}>
            {LABEL_HARI[h.hari].slice(0, 3)}
          </span>
        ))}
      </div>

      {/* TODO(desain): mockup menulis "Siswa Hadir Tepat Waktu" dan satuan "Siswa"; di sini dihitung per siswa per sesi,
          dan Hadir termasuk yang terlambat (PLAN.md §4 no. 7). */}
      <ul className="mt-6 space-y-3 text-sm">
        <BarisLegenda warna="bg-primary" label="Hadir" jumlah={rekap.hadir} />
        <BarisLegenda warna="bg-status-izin" label="Izin / Sakit" jumlah={rekap.izinSakit} />
        <BarisLegenda warna="bg-status-alfa" label="Tanpa Keterangan (Alfa)" jumlah={rekap.alfa} merah={rekap.alfa > 0} />
      </ul>
    </>
  )
}

function BatangHari({ persen, adalahHariIni }: { persen: number | null; adalahHariIni: boolean }) {
  const judul = persen === null ? 'Belum ada presensi' : `${formatPersen(persen)} hadir`
  return (
    <div className="flex h-full flex-1 items-end" title={judul}>
      {persen === null ? (
        <div className="h-1 w-full rounded-sm bg-muted" />
      ) : (
        <div className={cn('w-full rounded-sm', adalahHariIni ? 'bg-primary-strong' : 'bg-primary/75')} style={{ height: `${persen}%` }} />
      )}
    </div>
  )
}

function BarisLegenda({ warna, label, jumlah, merah = false }: { warna: string; label: string; jumlah: number; merah?: boolean }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2.5">
        <span className={cn('size-2.5 rounded-full', warna)} aria-hidden="true" />
        {label}
      </span>
      <span className={cn('font-medium tabular-nums', merah && 'text-destructive')}>{jumlah.toLocaleString('id-ID')} Presensi</span>
    </li>
  )
}
