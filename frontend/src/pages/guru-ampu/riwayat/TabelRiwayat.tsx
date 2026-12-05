import { Eye, History, Loader2, Printer } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen, formatRentangJam, formatTanggalPanjang } from '@/lib/format'
import type { SesiRiwayat } from '@/services/guruAmpuService'

type Props = {
  /** null = masih memuat. */
  data: SesiRiwayat[] | null
  offset: number
  /** Kunci sesi ("idJadwal|tanggal") yang PDF-nya sedang diunduh. */
  sedangMencetak: string | null
  onDetail: (sesi: SesiRiwayat) => void
  onCetak: (sesi: SesiRiwayat) => void
}

export function kunciSesi(sesi: Pick<SesiRiwayat, 'idJadwal' | 'tanggal'>) {
  return `${sesi.idJadwal}|${sesi.tanggal}`
}

export function TabelRiwayat({ data, offset, sedangMencetak, onDetail, onCetak }: Props) {
  if (data === null) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
        <History className="size-10 opacity-60" />
        Belum ada riwayat absensi pada periode ini.
        <span className="text-xs">Coba ubah rentang tanggal atau kelas.</span>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] border-separate border-spacing-y-2 text-sm">
        <thead>
          <tr className="text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <th className="px-4 py-1">No</th>
            <th className="px-3 py-1">Tanggal &amp; Sesi</th>
            <th className="px-3 py-1">Kelas</th>
            <th className="px-3 py-1 text-center">Rekap Hadir</th>
            <th className="px-3 py-1 text-center">Izin/Sakit</th>
            <th className="px-3 py-1 text-center">Alfa</th>
            <th className="px-4 py-1 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {data.map((sesi, i) => (
            <tr key={kunciSesi(sesi)} className="bg-muted">
              <td className="rounded-l-xl px-4 py-3 text-muted-foreground">{String(offset + i + 1).padStart(2, '0')}</td>
              <td className="px-3 py-3">
                <p className="font-medium">{formatTanggalPanjang(`${sesi.tanggal}T00:00:00+07:00`)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatRentangJam(sesi.jamMulai, sesi.jamSelesai)} • Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai} • {sesi.namaMapel}
                </p>
              </td>
              <td className="px-3 py-3">
                <span className="inline-block rounded-lg bg-card px-3 py-1 font-medium">Kelas {sesi.namaKelas}</span>
              </td>
              <td className="px-3 py-3 text-center">
                <span className="inline-block rounded-lg bg-badge-aktif px-2.5 py-1 text-xs font-medium text-badge-aktif-foreground">
                  {sesi.hadir} Hadir{sesi.persenHadir !== null && ` (${formatPersen(sesi.persenHadir)})`}
                </span>
              </td>
              <td className="px-3 py-3 text-center">
                <IzinSakit izin={sesi.izin} sakit={sesi.sakit} />
              </td>
              <td className="px-3 py-3 text-center">
                {sesi.alfa > 0 ? (
                  <span className="rounded bg-badge-bahaya px-2 py-0.5 text-xs font-medium text-badge-bahaya-foreground">{sesi.alfa} Alfa</span>
                ) : (
                  <span className="text-muted-foreground">–</span>
                )}
              </td>
              <td className="rounded-r-xl px-4 py-3">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onDetail(sesi)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    <Eye className="size-4" />
                    Detail
                  </button>
                  <button
                    type="button"
                    onClick={() => onCetak(sesi)}
                    disabled={sedangMencetak === kunciSesi(sesi)}
                    aria-label={`Unduh PDF presensi kelas ${sesi.namaKelas} ${sesi.tanggal}`}
                    title="Unduh PDF sesi ini"
                    className="inline-flex size-9 items-center justify-center rounded-lg bg-card hover:bg-surface disabled:opacity-60"
                  >
                    {sedangMencetak === kunciSesi(sesi) ? <Loader2 className="size-4 animate-spin" /> : <Printer className="size-4" />}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function IzinSakit({ izin, sakit }: { izin: number; sakit: number }) {
  const bagian: string[] = []
  if (sakit > 0) bagian.push(`${sakit} Sakit`)
  if (izin > 0) bagian.push(`${izin} Izin`)
  if (bagian.length === 0) return <span className="text-muted-foreground">–</span>
  return (
    <span className="rounded bg-badge-peringatan px-2 py-0.5 text-xs font-medium text-badge-peringatan-foreground">{bagian.join(', ')}</span>
  )
}
