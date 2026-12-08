import { ChevronRight, Search } from 'lucide-react'
import type { StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTanggalBerhari, namaBulan } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { HariRiwayat } from '@/services/portalOrangTuaService'
import { BadgeKehadiran, LABEL_STATUS_ORANG_TUA } from '../bersama/BadgeKehadiran'

export type FilterStatus = StatusKehadiran | 'SEMUA'

const PILIHAN_FILTER: FilterStatus[] = ['SEMUA', 'HADIR', 'HADIR_TERLAMBAT', 'IZIN', 'SAKIT', 'ALFA']

type Props = {
  bulan: string
  /** null = sedang memuat. */
  hari: HariRiwayat[] | null
  jumlahSemua: number
  filter: FilterStatus
  onFilter: (f: FilterStatus) => void
  cari: string
  onCari: (teks: string) => void
  tanggalTerpilih: string | null
  onPilih: (tanggal: string) => void
}

function keteranganTiba(h: HariRiwayat): string {
  return h.jamTiba ? `Tiba: ${h.jamTiba} WIB (terlambat)` : 'Tidak tercatat terlambat'
}

/** Filter chip + pencarian + daftar hari (tabel di desktop, kartu di mobile). */
export function DaftarRiwayat({ bulan, hari, jumlahSemua, filter, onFilter, cari, onCari, tanggalTerpilih, onPilih }: Props) {
  return (
    <section className="flex flex-col rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter status" className="flex gap-1.5 overflow-x-auto pb-1">
          {PILIHAN_FILTER.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => onFilter(f)}
              className={cn(
                'min-h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors',
                filter === f ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
              )}
            >
              {f === 'SEMUA' ? 'Semua' : LABEL_STATUS_ORANG_TUA[f]}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-56">
          <Search className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={cari}
            onChange={(e) => onCari(e.target.value)}
            placeholder="Cari tanggal…"
            aria-label="Cari tanggal atau ringkasan jam pelajaran"
            className="h-9 w-full rounded-full border bg-card pr-9 pl-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </div>

      {!hari && <Skeleton className="h-72 rounded-xl" />}
      {hari?.length === 0 && (
        <p className="rounded-xl bg-muted/60 p-8 text-center text-sm text-muted-foreground">
          {jumlahSemua === 0 ? 'Belum ada presensi tercatat pada bulan ini.' : 'Tidak ada hari yang cocok dengan filter. Coba ubah filter atau kata kunci.'}
        </p>
      )}

      {hari && hari.length > 0 && (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/60 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <th className="rounded-l-lg px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Ringkasan Jam</th>
                  <th className="rounded-r-lg px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {hari.map((h) => (
                  <tr
                    key={h.tanggal}
                    onClick={() => onPilih(h.tanggal)}
                    className={cn('cursor-pointer border-b last:border-0 hover:bg-muted/50', h.tanggal === tanggalTerpilih && 'bg-badge-aktif/40')}
                  >
                    <td className="px-4 py-3.5 font-semibold whitespace-nowrap">
                      <button type="button" className="text-left" aria-pressed={h.tanggal === tanggalTerpilih}>
                        {formatTanggalBerhari(h.tanggal)}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{h.ringkasanJam}</td>
                    <td className="px-4 py-3.5">
                      <BadgeKehadiran status={h.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2.5 md:hidden">
            {hari.map((h) => (
              <li key={h.tanggal}>
                <button
                  type="button"
                  onClick={() => onPilih(h.tanggal)}
                  aria-pressed={h.tanggal === tanggalTerpilih}
                  className={cn('w-full rounded-xl border bg-muted/40 p-3 text-left', h.tanggal === tanggalTerpilih && 'border-primary/40 bg-badge-aktif/50')}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{formatTanggalBerhari(h.tanggal)}</span>
                    <BadgeKehadiran status={h.status} />
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium">{keteranganTiba(h)}</span>
                    <span className="inline-flex items-center font-semibold text-primary">
                      Rincian Jam <ChevronRight className="size-3.5" />
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">{h.ringkasanJam}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
        <span>
          Menampilkan {hari?.length ?? 0} dari {jumlahSemua} hari tercatat ({namaBulan(bulan)})
        </span>
        <span>Klik baris untuk melihat rincian jam pelajaran</span>
      </div>
    </section>
  )
}
