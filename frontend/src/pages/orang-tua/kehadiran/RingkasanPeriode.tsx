import { formatPersen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { RingkasanPeriode as Ringkasan } from '@/services/portalOrangTuaService'

type Warna = 'hadir' | 'terlambat' | 'alfa' | 'biasa'

export type ItemRingkasan = { label: string; nilai: string; warna: Warna }

const KELAS_WARNA: Record<Warna, string> = {
  hadir: 'text-status-hadir',
  terlambat: 'text-status-terlambat',
  alfa: 'text-status-alfa',
  biasa: 'text-foreground',
}

/** Angka berwarna hanya bila bukan nol, agar perhatian tertuju ke yang perlu. */
function warnaBilaAda(jumlah: number, warna: Warna): Warna {
  return jumlah > 0 ? warna : 'biasa'
}

export function teksPersen(persen: number | null): string {
  return persen === null ? '–' : formatPersen(persen)
}

/** Hadir %, Terlambat, Izin, Sakit, Alfa (jam) untuk baris ringkasan bawah tabel. */
export function itemRingkasan(r: Ringkasan): ItemRingkasan[] {
  return [
    { label: 'Hadir', nilai: teksPersen(r.persenHadir), warna: 'hadir' },
    { label: 'Terlambat', nilai: String(r.terlambat), warna: warnaBilaAda(r.terlambat, 'terlambat') },
    { label: 'Izin', nilai: String(r.izin), warna: 'biasa' },
    { label: 'Sakit', nilai: String(r.sakit), warna: 'biasa' },
    // TODO(desain): "jam" di desain dihitung per sesi (satu blok jam pelajaran), sesuai kolom tabel.
    { label: 'Alfa', nilai: `${r.alfaSesi} jam`, warna: warnaBilaAda(r.alfaSesi, 'alfa') },
  ]
}

/** Baris abu di dasar tabel (layar lebar): judul periode di kiri, angka ringkasan di kanan. */
export function BarisRingkasan({ judul, keterangan, item }: { judul: string; keterangan: string; item: ItemRingkasan[] }) {
  return (
    <div className="hidden items-center justify-between gap-4 border-t border-border bg-muted/50 px-5 py-3 md:flex">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{judul}</p>
        <p className="text-xs text-muted-foreground">{keterangan}</p>
      </div>
      <dl className="flex divide-x divide-border">
        {item.map((i) => (
          <div key={i.label} className="min-w-20 px-4 text-center">
            <dt className="text-xs text-muted-foreground">{i.label}</dt>
            <dd className={cn('text-base font-semibold tabular-nums', KELAS_WARNA[i.warna])}>{i.nilai}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** Tiga kartu angka di atas daftar (HP). */
export function KartuRingkasanHp({ item }: { item: ItemRingkasan[] }) {
  return (
    <div className="mb-3 grid grid-cols-3 gap-2.5 md:hidden">
      {item.map((i) => (
        <div key={i.label} className="rounded-xl border border-border bg-card px-3 py-2.5 shadow-xs">
          <p className="truncate text-xs text-muted-foreground">{i.label}</p>
          <p className={cn('text-xl font-bold tabular-nums', KELAS_WARNA[i.warna])}>{i.nilai}</p>
        </div>
      ))}
    </div>
  )
}
