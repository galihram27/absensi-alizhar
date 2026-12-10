import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { StatusKehadiranBadge } from '@/components/bersama/StatusKehadiranBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatJam } from '@/lib/format'
import type { PresensiHarian, SesiPresensi } from '@/services/portalOrangTuaService'
import { BadgeKehadiran } from '../bersama/BadgeKehadiran'

/** "1–2" untuk sesi dua jam pelajaran, "3" untuk satu jam. */
function nomorJam(sesi: SesiPresensi): string {
  if (sesi.jamKeMulai === sesi.jamKeSelesai) return String(sesi.jamKeMulai)
  return `${sesi.jamKeMulai}–${sesi.jamKeSelesai}`
}

/** Badge status sesi; sesi yang belum diabsen dibedakan antara "sudah lewat" dan "belum dimulai". */
function BadgeSesi({ sesi, ringkas = false }: { sesi: SesiPresensi; ringkas?: boolean }) {
  if (sesi.waktuInput) return <BadgeKehadiran status={sesi.status} />
  let label = ringkas ? 'Nanti' : 'Belum dimulai'
  if (sesi.sudahDimulai) label = ringkas ? 'Belum' : 'Belum diabsen'
  return <StatusKehadiranBadge status="MENUNGGU" label={label} />
}

/** Kartu "Per jam pelajaran" hari ini: tabel di desktop, daftar di HP. */
export function KartuPerJam({ hari, kelas }: { hari: PresensiHarian | null; kelas: string }) {
  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul="Per jam pelajaran" kanan={<span className="text-xs text-muted-foreground">Kelas {kelas}</span>} />

      {!hari && (
        <div className="space-y-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      )}
      {hari && !hari.hariSekolah && <PesanKosong teks="Hari ini bukan hari sekolah." />}
      {hari && hari.hariSekolah && hari.sesi.length === 0 && <PesanKosong teks="Belum ada jadwal pelajaran untuk kelas ini hari ini." />}

      {hari && hari.sesi.length > 0 && (
        <>
          <ul className="divide-y divide-border md:hidden">
            {hari.sesi.map((s) => (
              <li key={s.idJadwal} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="w-16 shrink-0">
                  <p className="text-xs font-semibold">Jam {nomorJam(s)}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">{s.mulai}</p>
                </div>
                <p className="min-w-0 flex-1 truncate">{s.mapel}</p>
                <BadgeSesi sesi={s} ringkas />
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Jam</th>
                  <th className="px-4 py-2.5 font-semibold">Mata pelajaran</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5">
                    <span className="sr-only">Waktu dicatat</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {hari.sesi.map((s) => (
                  <tr key={s.idJadwal}>
                    <td className="px-5 py-3">
                      <p className="font-semibold">{nomorJam(s)}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {s.mulai}–{s.selesai}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{s.mapel}</p>
                      <p className="text-xs text-muted-foreground">{s.guru}</p>
                    </td>
                    <td className="px-4 py-3">
                      <BadgeSesi sesi={s} />
                    </td>
                    <td className="px-5 py-3 text-right text-xs whitespace-nowrap text-muted-foreground">
                      {s.waktuInput && `Dicatat ${formatJam(s.waktuInput)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Kartu>
  )
}

function PesanKosong({ teks }: { teks: string }) {
  return <p className="px-5 py-10 text-center text-sm text-muted-foreground">{teks}</p>
}
