import { Link } from 'react-router'
import { CalendarDays, Plus } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { namaBulan } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { DashboardOrangTua } from '@/services/portalOrangTuaService'
import { KartuMurid } from '../bersama/KartuMurid'
import { labelStatusHariIni, totalHadir } from './ringkasan'

/** Bagian atas dashboard versi mobile: kartu murid + status hari ini, tombol cepat, ringkasan bulan. */
export function RingkasanMobile({ data }: { data: DashboardOrangTua | null }) {
  if (!data) return <Skeleton className="mb-4 h-64 rounded-2xl lg:hidden" />
  const { hariIni, ringkasanBulan: r } = data

  return (
    <div className="mb-4 space-y-4 lg:hidden">
      <KartuMurid murid={data.murid}>
        <div className="rounded-xl border border-status-hadir/30 bg-badge-aktif/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status Hari Ini</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-badge-aktif px-2.5 py-0.5 text-xs font-bold text-badge-aktif-foreground uppercase">
              <span className="size-1.5 rounded-full bg-status-hadir" aria-hidden="true" />
              {labelStatusHariIni(hariIni)}
            </span>
          </div>
          <p className="mt-1.5 text-sm">
            {hariIni.hariSekolah ? `Hadir di ${hariIni.jumlahHadir} dari ${hariIni.jumlahSesi} jam pelajaran` : 'Hari ini bukan hari sekolah'}
          </p>
        </div>
      </KartuMurid>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/orang-tua/izin" className="rounded-2xl bg-primary p-4 text-primary-foreground shadow-sm">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-white/15">
            <Plus className="size-5" />
          </span>
          <p className="mt-3 text-sm font-semibold">+ Ajukan Izin / Sakit</p>
          <p className="text-xs text-white/80">Kirim ke Wali Kelas</p>
        </Link>
        <Link to="/orang-tua/riwayat" className="rounded-2xl border bg-card p-4 shadow-sm">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-badge-aktif text-primary">
            <CalendarDays className="size-5" />
          </span>
          <p className="mt-3 text-sm font-semibold">Riwayat &amp; Rekap</p>
          <p className="text-xs text-muted-foreground">Ringkasan bulanan</p>
        </Link>
      </div>

      <section className="rounded-2xl border bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Ringkasan Bulan Ini</h2>
          <span className="rounded-md bg-badge-aktif px-2 py-0.5 text-xs font-medium text-badge-aktif-foreground">{namaBulan(data.bulan, 'short')}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          <TileAngka label="Hadir" nilai={totalHadir(r)} warna="border-status-hadir/30 bg-status-hadir/5 text-status-hadir-foreground" />
          <TileAngka label="Terlambat" nilai={r.hadirTerlambat} warna="border-status-terlambat/30 bg-status-terlambat/5 text-status-terlambat-foreground" />
          <TileAngka label="Izin/Sakit" nilai={r.izin + r.sakit} warna="border-status-izin/30 bg-status-izin/5 text-status-izin-foreground" />
          <TileAngka label="Tidak Hadir" nilai={r.alfa} warna="border-status-alfa/30 bg-status-alfa/5 text-status-alfa-foreground" />
        </div>
      </section>
    </div>
  )
}

function TileAngka({ label, nilai, warna }: { label: string; nilai: number; warna: string }) {
  return (
    <div className={cn('rounded-xl border px-1 py-3 text-center', warna)}>
      <p className="text-xl font-bold tabular-nums">{nilai}</p>
      <p className="text-[11px] text-foreground">{label}</p>
    </div>
  )
}
