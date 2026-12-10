import { StatusKehadiranBadge } from '@/components/bersama/StatusKehadiranBadge'
import { formatHariTanggalPendek } from '@/lib/tanggal'
import type { HariKehadiran, KehadiranHarian } from '@/services/portalOrangTuaService'
import { BadgeKehadiran } from '../bersama/BadgeKehadiran'
import { TitikStatus } from '../bersama/LegendaStatus'

type Kolom = KehadiranHarian['kolomJam'][number]

function labelKolom(k: Kolom): string {
  return k.jamKeMulai === k.jamKeSelesai ? `Jam ${k.jamKeMulai}` : `Jam ${k.jamKeMulai}–${k.jamKeSelesai}`
}

function sesiPadaKolom(hari: HariKehadiran, kolom: Kolom) {
  return hari.sesi.find((s) => s.jamKeMulai === kolom.jamKeMulai) ?? null
}

/** Status harian: badge bila sudah ada presensi; selain itu teks "Belum berlangsung" / badge "Belum diabsen". */
function StatusHari({ hari, ringkas = false }: { hari: HariKehadiran; ringkas?: boolean }) {
  if (hari.status) {
    // Di HP "Hadir terlambat" disingkat agar badge muat di samping tanggal.
    if (ringkas && hari.status === 'HADIR_TERLAMBAT') return <StatusKehadiranBadge status="HADIR_TERLAMBAT" label="Terlambat" />
    return <BadgeKehadiran status={hari.status} />
  }
  if (!hari.berlangsung) return <span className="text-xs text-muted-foreground">Belum berlangsung</span>
  return <StatusKehadiranBadge status="MENUNGGU" label="Belum diabsen" />
}

/** Tabel hari × jam pelajaran (layar lebar) dan daftar hari dengan deretan titik (HP). */
export function TabelHarian({ data, hari }: { data: KehadiranHarian; hari: HariKehadiran[] }) {
  if (hari.length === 0) {
    return <p className="px-5 py-12 text-center text-sm text-muted-foreground">Belum ada presensi pada periode ini.</p>
  }

  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {hari.map((h) => (
          <li key={h.tanggal} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="text-sm font-medium">{formatHariTanggalPendek(h.tanggal)}</p>
              <div className="mt-1.5 flex gap-1.5">
                {data.kolomJam.map((k) => {
                  const sesi = sesiPadaKolom(h, k)
                  return sesi ? <TitikStatus key={k.jamKeMulai} status={sesi.status} /> : null
                })}
              </div>
            </div>
            <StatusHari hari={h} ringkas />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[48rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Tanggal</th>
              <th className="px-4 py-2.5 font-semibold">Status harian</th>
              {data.kolomJam.map((k) => (
                <th key={k.jamKeMulai} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                  {labelKolom(k)}
                </th>
              ))}
              <th className="px-5 py-2.5 font-semibold">Masuk gerbang</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {hari.map((h) => (
              <tr key={h.tanggal}>
                <td className="px-5 py-3 font-medium whitespace-nowrap">{formatHariTanggalPendek(h.tanggal)}</td>
                <td className="px-4 py-3">
                  <StatusHari hari={h} />
                </td>
                {data.kolomJam.map((k) => {
                  const sesi = sesiPadaKolom(h, k)
                  return (
                    <td key={k.jamKeMulai} className="px-4 py-3">
                      {sesi ? <TitikStatus status={sesi.status} /> : <span className="text-muted-foreground">–</span>}
                    </td>
                  )
                })}
                <td className="px-5 py-3 tabular-nums">
                  {h.jamTiba ? <span className="font-medium text-status-terlambat">{h.jamTiba}</span> : <span className="text-muted-foreground">–</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
