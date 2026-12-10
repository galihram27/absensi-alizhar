import { CalendarX2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { LABEL_HARI } from '@/lib/format'
import type { SesiGuru } from '@/services/guruAmpuService'
import { AksiSesi, BadgeStatusSesi } from '../bersama/StatusSesi'

type Props = {
  /** null = masih memuat. */
  sesi: SesiGuru[] | null
  hariIni: string
  tampilkanHari: boolean
}

/** Isi kartu jadwal: tabel sesi (layar lebar) / daftar (HP), plus ringkasan jumlah sesi di kaki kartu. */
export function TabelJadwal({ sesi, hariIni, tampilkanHari }: Props) {
  if (sesi === null) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }

  if (sesi.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-sm text-muted-foreground">
        <CalendarX2 className="size-9 opacity-60" />
        Tidak ada jadwal mengajar untuk pilihan ini.
      </div>
    )
  }

  const jumlahJamPelajaran = sesi.reduce((total, s) => total + (s.jamKeSelesai - s.jamKeMulai + 1), 0)

  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {sesi.map((s) => (
          <li key={`${s.idJadwal}-${s.tanggal}`} className="space-y-2 px-5 py-3.5 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  Kelas {s.kelas.nama} · {s.mapel.nama}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tampilkanHari && `${LABEL_HARI[s.hari]} · `}Jam {s.jamKeMulai}–{s.jamKeSelesai} · {s.jamMulai}–{s.jamSelesai} · {s.ruang.nama}
                </p>
              </div>
              <AksiSesi sesi={s} hariIni={hariIni} />
            </div>
            <BadgeStatusSesi status={s.status} />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              {tampilkanHari && <th className="px-5 py-2.5 font-semibold">Hari</th>}
              <th className="px-5 py-2.5 font-semibold">Jam</th>
              <th className="px-5 py-2.5 font-semibold">Waktu</th>
              <th className="px-5 py-2.5 font-semibold">Kelas</th>
              <th className="px-5 py-2.5 font-semibold">Mata pelajaran</th>
              <th className="px-5 py-2.5 font-semibold">Ruang</th>
              <th className="px-5 py-2.5 font-semibold">Status</th>
              <th className="px-5 py-2.5">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sesi.map((s) => (
              <tr key={`${s.idJadwal}-${s.tanggal}`}>
                {tampilkanHari && <td className="px-5 py-3">{LABEL_HARI[s.hari]}</td>}
                <td className="px-5 py-3 tabular-nums">
                  {s.jamKeMulai}–{s.jamKeSelesai}
                </td>
                <td className="px-5 py-3 text-muted-foreground tabular-nums">
                  {s.jamMulai}–{s.jamSelesai}
                </td>
                <td className="px-5 py-3 font-semibold">{s.kelas.nama}</td>
                <td className="px-5 py-3">{s.mapel.nama}</td>
                <td className="px-5 py-3">{s.ruang.nama}</td>
                <td className="px-5 py-3">
                  <BadgeStatusSesi status={s.status} />
                </td>
                <td className="px-5 py-3 text-right">
                  <AksiSesi sesi={s} hariIni={hariIni} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="border-t border-border px-5 py-3 text-[13px] text-muted-foreground">
        {sesi.length} sesi · {jumlahJamPelajaran} jam pelajaran
      </p>
    </>
  )
}
