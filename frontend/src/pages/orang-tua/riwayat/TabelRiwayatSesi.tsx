import { History } from 'lucide-react'
import { StatusKehadiranBadge, type StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatHariTanggalPendek } from '@/lib/tanggal'
import type { BarisRiwayat, StatusBarisRiwayat } from '@/services/portalOrangTuaService'

// Catatan gerbang (TERLAMBAT) memakai warna "Hadir terlambat" dengan label "Terlambat".
const TAMPILAN_STATUS: Record<StatusBarisRiwayat, { status: StatusKehadiran; label: string }> = {
  HADIR: { status: 'HADIR', label: 'Hadir' },
  HADIR_TERLAMBAT: { status: 'HADIR_TERLAMBAT', label: 'Hadir terlambat' },
  TERLAMBAT: { status: 'HADIR_TERLAMBAT', label: 'Terlambat' },
  IZIN: { status: 'IZIN', label: 'Izin' },
  SAKIT: { status: 'SAKIT', label: 'Sakit' },
  ALFA: { status: 'ALFA', label: 'Alfa' },
}

function BadgeBaris({ status }: { status: StatusBarisRiwayat }) {
  const tampilan = TAMPILAN_STATUS[status]
  return <StatusKehadiranBadge status={tampilan.status} label={tampilan.label} />
}

/** "1–2", "3", atau null untuk catatan gerbang. */
function teksJam(b: BarisRiwayat): string | null {
  if (b.jamKeMulai === null || b.jamKeSelesai === null) return null
  return b.jamKeMulai === b.jamKeSelesai ? String(b.jamKeMulai) : `${b.jamKeMulai}–${b.jamKeSelesai}`
}

/** Baris kecil di HP: "Jam 1–2 · Budi Santoso", atau keterangan untuk gerbang/izin seharian. */
function keteranganHp(b: BarisRiwayat): string {
  if (b.jenis === 'GERBANG' || b.guru === null) return b.keterangan ?? `Jam ${teksJam(b)}`
  return `Jam ${teksJam(b)} · ${b.guru}`
}

/** Baris yang tanggalnya sama dikelompokkan untuk tampilan HP (urutan dari server dipertahankan). */
function kelompokPerTanggal(data: BarisRiwayat[]) {
  const kelompok: { tanggal: string; baris: BarisRiwayat[] }[] = []
  for (const b of data) {
    const terakhir = kelompok[kelompok.length - 1]
    if (terakhir && terakhir.tanggal === b.tanggal) terakhir.baris.push(b)
    else kelompok.push({ tanggal: b.tanggal, baris: [b] })
  }
  return kelompok
}

/** Tabel riwayat per sesi (layar lebar) dan daftar per tanggal (HP). null = masih memuat. */
export function TabelRiwayatSesi({ data }: { data: BarisRiwayat[] | null }) {
  if (data === null) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
    )
  }
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-sm text-muted-foreground">
        <History className="size-10 opacity-60" />
        Belum ada catatan presensi pada rentang ini.
        <span className="text-xs">Coba ubah tanggal atau status.</span>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4 p-4 md:hidden">
        {kelompokPerTanggal(data).map((k) => (
          <section key={k.tanggal}>
            <h3 className="mb-2 text-sm font-semibold">{formatHariTanggalPendek(k.tanggal)}</h3>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {k.baris.map((b) => (
                <li key={b.kunci} className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{b.jenis === 'GERBANG' ? 'Terlambat di gerbang' : b.mapel}</p>
                    <p className="truncate text-xs text-muted-foreground">{keteranganHp(b)}</p>
                  </div>
                  <BadgeBaris status={b.status} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Tanggal</th>
              <th className="px-4 py-2.5 font-semibold">Jam</th>
              <th className="px-4 py-2.5 font-semibold">Mata pelajaran</th>
              <th className="px-4 py-2.5 font-semibold">Guru</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-5 py-2.5 font-semibold">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((b) => (
              <tr key={b.kunci}>
                <td className="px-5 py-3 whitespace-nowrap">{formatHariTanggalPendek(b.tanggal)}</td>
                <td className="px-4 py-3 tabular-nums">{teksJam(b) ?? <span className="text-muted-foreground">–</span>}</td>
                <td className="px-4 py-3">{b.mapel}</td>
                <td className="px-4 py-3">{b.guru ?? <span className="text-muted-foreground">–</span>}</td>
                <td className="px-4 py-3">
                  <BadgeBaris status={b.status} />
                </td>
                <td className="px-5 py-3">{b.keterangan ?? <span className="text-muted-foreground">–</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
