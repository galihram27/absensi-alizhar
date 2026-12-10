import { History, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPersen } from '@/lib/format'
import { formatTanggalBerhari } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { SesiRiwayat } from '@/services/guruAmpuService'

type Props = {
  /** null = masih memuat. */
  data: SesiRiwayat[] | null
  /** Kunci sesi ("idJadwal|tanggal") yang PDF-nya sedang diunduh. */
  sedangMencetak: string | null
  onDetail: (sesi: SesiRiwayat) => void
  onCetak: (sesi: SesiRiwayat) => void
}

export function kunciSesi(sesi: Pick<SesiRiwayat, 'idJadwal' | 'tanggal'>) {
  return `${sesi.idJadwal}|${sesi.tanggal}`
}

/** Tabel riwayat sesi yang sudah diabsen; di HP menjadi daftar. Diletakkan di kartu tanpa padding. */
export function TabelRiwayat({ data, sedangMencetak, onDetail, onCetak }: Props) {
  if (data === null) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-sm text-muted-foreground">
        <History className="size-10 opacity-60" />
        Belum ada riwayat absensi pada periode ini.
        <span className="text-xs">Coba ubah rentang tanggal atau kelas.</span>
      </div>
    )
  }

  const propsAksi = { sedangMencetak, onDetail, onCetak }
  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {data.map((sesi) => (
          <li key={kunciSesi(sesi)} className="space-y-2 px-5 py-3.5 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  Kelas {sesi.namaKelas} <span className="font-normal text-muted-foreground">· {sesi.namaMapel}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatTanggalBerhari(sesi.tanggal)} · Jam {sesi.jamKeMulai}–{sesi.jamKeSelesai}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <TombolAksi sesi={sesi} {...propsAksi} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Hadir <TeksHadir sesi={sesi} /> · Izin/Sakit <span className="text-foreground">{sesi.izin + sesi.sakit}</span> · Alfa{' '}
              <TeksAlfa alfa={sesi.alfa} />
            </p>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Tanggal</th>
              <th className="px-4 py-2.5 font-semibold">Jam</th>
              <th className="px-4 py-2.5 font-semibold">Kelas</th>
              <th className="px-4 py-2.5 text-right font-semibold">Hadir</th>
              <th className="px-4 py-2.5 text-right font-semibold">Izin/Sakit</th>
              <th className="px-4 py-2.5 text-right font-semibold">Alfa</th>
              <th className="px-5 py-2.5">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((sesi) => (
              <tr key={kunciSesi(sesi)}>
                <td className="px-5 py-3 whitespace-nowrap">{formatTanggalBerhari(sesi.tanggal)}</td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums">
                  {sesi.jamKeMulai}–{sesi.jamKeSelesai} · {sesi.jamMulai}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold">{sesi.namaKelas}</p>
                  <p className="text-xs text-muted-foreground">{sesi.namaMapel}</p>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <TeksHadir sesi={sesi} />
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{sesi.izin + sesi.sakit || '–'}</td>
                <td className="px-4 py-3 text-right">
                  <TeksAlfa alfa={sesi.alfa} />
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    <TombolAksi sesi={sesi} {...propsAksi} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

/** "11 (84,6%)" */
function TeksHadir({ sesi }: { sesi: SesiRiwayat }) {
  return (
    <span className="tabular-nums">
      <span className="text-foreground">{sesi.hadir}</span>
      {sesi.persenHadir !== null && <span className="text-muted-foreground"> ({formatPersen(sesi.persenHadir)})</span>}
    </span>
  )
}

function TeksAlfa({ alfa }: { alfa: number }) {
  return <span className={cn('tabular-nums', alfa > 0 ? 'font-semibold text-status-alfa' : 'text-foreground')}>{alfa || '–'}</span>
}

type PropsAksi = { sesi: SesiRiwayat } & Pick<Props, 'sedangMencetak' | 'onDetail' | 'onCetak'>

function TombolAksi({ sesi, sedangMencetak, onDetail, onCetak }: PropsAksi) {
  const mencetak = sedangMencetak === kunciSesi(sesi)
  return (
    <>
      <Button variant="outline" size="sm" className="h-8 rounded-lg bg-card" onClick={() => onDetail(sesi)}>
        Detail
      </Button>
      <button
        type="button"
        onClick={() => onCetak(sesi)}
        disabled={mencetak}
        aria-label={`Unduh PDF presensi kelas ${sesi.namaKelas} ${sesi.tanggal}`}
        title="Unduh PDF sesi ini"
        className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60"
      >
        {mencetak ? <Loader2 className="size-4 animate-spin" /> : <Printer className="size-4" />}
      </button>
    </>
  )
}
