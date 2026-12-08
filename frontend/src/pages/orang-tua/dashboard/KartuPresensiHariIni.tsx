import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { PresensiHarian } from '@/services/portalOrangTuaService'
import { ItemSesi } from '../bersama/ItemSesi'
import { LegendaStatus } from '../bersama/LegendaStatus'

/** Kartu "Status Kehadiran Per Jam Pelajaran Hari Ini". */
export function KartuPresensiHariIni({ hari, kelas }: { hari: PresensiHarian | null; kelas: string }) {
  return (
    <section className="flex flex-col rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-semibold md:text-lg">
            Status Kehadiran Per Jam Pelajaran Hari Ini
            <span className="rounded-md bg-badge-aktif px-2 py-0.5 text-xs font-medium text-badge-aktif-foreground">Kelas {kelas}</span>
          </h2>
          <p className="text-xs text-muted-foreground">Pembaruan langsung setelah guru mata pelajaran menyimpan presensi</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-status-hadir/30 bg-badge-aktif px-3 py-1 text-xs font-medium text-badge-aktif-foreground">
          <span className="size-1.5 animate-pulse rounded-full bg-status-hadir" aria-hidden="true" />
          Real-Time • Update Otomatis dari Guru Ampu
        </span>
      </div>

      <LegendaStatus judul="Keterangan warna status:" className="mb-4 rounded-xl border bg-muted/50 px-4 py-3" />

      <div className="flex-1 space-y-2.5">
        {!hari && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        {hari && !hari.hariSekolah && <PesanKosong teks="Hari ini bukan hari sekolah. Tidak ada jadwal pelajaran." />}
        {hari && hari.hariSekolah && hari.sesi.length === 0 && <PesanKosong teks="Belum ada jadwal pelajaran untuk kelas ini hari ini." />}
        {hari?.sesi.map((s) => <ItemSesi key={s.idJadwal} sesi={s} />)}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs">
        <span className="text-muted-foreground">Diperbarui otomatis setiap 30 detik</span>
        <Link to="/orang-tua/kehadiran" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          Lihat Detail Presensi Harian <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </section>
  )
}

function PesanKosong({ teks }: { teks: string }) {
  return <p className="rounded-xl bg-muted/60 p-6 text-center text-sm text-muted-foreground">{teks}</p>
}
