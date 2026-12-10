import { namaBulan } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { BulanSemester } from '@/services/portalOrangTuaService'
import { teksPersen } from './RingkasanPeriode'

type Props = { bulan: BulanSemester[]; onLihatBulan: (bulan: string) => void }

function BarPersen({ persen, className }: { persen: number | null; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-muted', className)}>
      <div className="h-full rounded-full bg-primary" style={{ width: `${persen ?? 0}%` }} />
    </div>
  )
}

function warnaAngka(jumlah: number, warna: string) {
  return jumlah > 0 ? warna : 'text-foreground'
}

/** Tab "Semester": satu baris per bulan; "Lihat bulan" membuka tab Bulan untuk bulan tersebut. */
export function TabelSemester({ bulan, onLihatBulan }: Props) {
  if (bulan.length === 0) {
    return <p className="px-5 py-12 text-center text-sm text-muted-foreground">Belum ada presensi pada semester ini.</p>
  }

  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {bulan.map((b) => (
          <li key={b.bulan}>
            <button type="button" onClick={() => onLihatBulan(b.bulan)} className="w-full px-4 py-3.5 text-left hover:bg-muted/40">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold">
                  {namaBulan(b.bulan).split(' ')[0]}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    · {b.hariEfektif} hari{b.berjalan && ' · berjalan'}
                  </span>
                </p>
                <p className="text-sm font-semibold tabular-nums">{teksPersen(b.persenHadir)}</p>
              </div>
              <BarPersen persen={b.persenHadir} className="mt-2" />
              <dl className="mt-3 grid grid-cols-4 rounded-lg bg-muted/60 py-2 text-center">
                <AngkaKecil label="Terlambat" nilai={b.terlambat} warna={warnaAngka(b.terlambat, 'text-status-terlambat')} />
                <AngkaKecil label="Izin" nilai={b.izin} />
                <AngkaKecil label="Sakit" nilai={b.sakit} />
                <AngkaKecil label="Alfa (jam)" nilai={b.alfaSesi} warna={warnaAngka(b.alfaSesi, 'text-status-alfa')} />
              </dl>
            </button>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[48rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Bulan</th>
              <th className="px-4 py-2.5 font-semibold">Hari sekolah</th>
              <th className="px-4 py-2.5 font-semibold">Kehadiran</th>
              <th className="px-4 py-2.5 text-right font-semibold">Terlambat</th>
              <th className="px-4 py-2.5 text-right font-semibold">Izin</th>
              <th className="px-4 py-2.5 text-right font-semibold">Sakit</th>
              <th className="px-4 py-2.5 text-right font-semibold">Alfa (jam)</th>
              <th className="px-5 py-2.5">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {bulan.map((b) => (
              <tr key={b.bulan}>
                <td className="px-5 py-3 font-semibold whitespace-nowrap">{namaBulan(b.bulan)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {b.hariEfektif}
                  {b.berjalan && <span className="text-muted-foreground"> (berjalan)</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <BarPersen persen={b.persenHadir} className="w-40" />
                    <span className="tabular-nums">{teksPersen(b.persenHadir)}</span>
                  </div>
                </td>
                <td className={cn('px-4 py-3 text-right tabular-nums', warnaAngka(b.terlambat, 'font-semibold text-status-terlambat'))}>{b.terlambat}</td>
                <td className="px-4 py-3 text-right tabular-nums">{b.izin}</td>
                <td className="px-4 py-3 text-right tabular-nums">{b.sakit}</td>
                <td className={cn('px-4 py-3 text-right tabular-nums', warnaAngka(b.alfaSesi, 'font-semibold text-status-alfa'))}>{b.alfaSesi}</td>
                <td className="px-5 py-3 text-right">
                  <button type="button" onClick={() => onLihatBulan(b.bulan)} className="text-xs font-semibold whitespace-nowrap text-primary hover:underline">
                    Lihat bulan
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function AngkaKecil({ label, nilai, warna = 'text-foreground' }: { label: string; nilai: number; warna?: string }) {
  return (
    <div>
      <dd className={cn('text-sm font-semibold tabular-nums', warna)}>{nilai}</dd>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
    </div>
  )
}
