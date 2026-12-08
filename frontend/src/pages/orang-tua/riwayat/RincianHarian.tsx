import type { Ref } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTanggalBerhari } from '@/lib/tanggal'
import type { PresensiHarian } from '@/services/portalOrangTuaService'
import { BadgeKehadiran } from '../bersama/BadgeKehadiran'
import { labelJamKe } from '../bersama/sesi'

type Props = {
  tanggal: string | null
  /** null = sedang memuat (bila tanggal terisi). */
  rincian: PresensiHarian | null
  error: string
  /** Dipakai halaman untuk menggulir ke panel ini di layar kecil. */
  ref?: Ref<HTMLElement>
}

function teksTiba(rincian: PresensiHarian): string {
  if (rincian.gerbang) return `Tiba: ${rincian.gerbang.jamTiba} WIB`
  return 'Tidak tercatat terlambat'
}

/** Panel "Rincian Jam Pelajaran Harian" untuk hari yang dipilih. */
export function RincianHarian({ tanggal, rincian, error, ref }: Props) {
  return (
    <section ref={ref} className="scroll-mt-4 rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="mb-4 flex items-start justify-between gap-3 border-b pb-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">Rincian Jam Pelajaran Harian</p>
          {tanggal && <h2 className="mt-1 text-lg font-semibold">{formatTanggalBerhari(tanggal)}</h2>}
          {rincian && (
            <p className="text-xs text-muted-foreground">
              {teksTiba(rincian)} • {rincian.ringkasanJam}
            </p>
          )}
        </div>
        {rincian?.statusHarian && <BadgeKehadiran status={rincian.statusHarian} />}
      </div>

      {!tanggal && <p className="py-8 text-center text-sm text-muted-foreground">Pilih salah satu hari untuk melihat rinciannya.</p>}
      {tanggal && error && <p className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
      {tanggal && !error && !rincian && (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      )}

      {rincian && (
        <ul className="space-y-2.5">
          {rincian.sesi.map((s) => (
            <li key={s.idJadwal} className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 p-3">
              <div className="min-w-0">
                <p className="text-xs">
                  <span className="font-semibold text-primary">{labelJamKe(s)}</span>
                  <span className="text-muted-foreground">
                    {' '}
                    • {s.mulai} – {s.selesai}
                  </span>
                </p>
                <p className="truncate font-semibold">{s.mapel}</p>
                <p className="truncate text-xs text-muted-foreground">Verifikasi: {s.pencatat ?? s.guru}</p>
              </div>
              <BadgeKehadiran status={s.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
