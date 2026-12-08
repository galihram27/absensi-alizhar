import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { formatJam } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { KehadiranAnak, SesiPresensi } from '@/services/portalOrangTuaService'
import { BadgeKehadiran, LABEL_STATUS_ORANG_TUA } from '../bersama/BadgeKehadiran'
import { ItemSesi } from '../bersama/ItemSesi'
import { keteranganInput, labelJamKe } from '../bersama/sesi'

type Props = {
  data: KehadiranAnak
  idTerpilih: number | null
  onPilih: (idJadwal: number) => void
}

/** Kalimat detail di bawah tabel untuk jam pelajaran yang dipilih. */
function detailSesi(sesi: SesiPresensi, data: KehadiranAnak): string {
  const awal = `${labelJamKe(sesi)} (${sesi.mulai} – ${sesi.selesai}) • ${sesi.mapel}`
  if (!sesi.waktuInput) return `${awal} — ${keteranganInput(sesi)}`
  const pencatatan = `${LABEL_STATUS_ORANG_TUA[sesi.status]}, dicatat ${sesi.pencatat} pukul ${formatJam(sesi.waktuInput)} WIB`
  if (sesi.status === 'HADIR_TERLAMBAT' && data.gerbang) {
    return `${awal} — ${pencatatan}. Tercatat tiba ${data.gerbang.jamTiba} WIB di gerbang & mengikuti pembinaan perpustakaan ${data.durasiPembinaanMenit} menit.`
  }
  return `${awal} — ${pencatatan}.`
}

/** Kartu "Presensi Per Jam Pelajaran": tabel di desktop, daftar kartu di mobile. */
export function TabelPresensi({ data, idTerpilih, onPilih }: Props) {
  const terpilih = data.sesi.find((s) => s.idJadwal === idTerpilih) ?? null

  return (
    <section className="flex flex-col rounded-xl bg-card p-4 shadow-sm md:p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold md:text-lg">Presensi Per Jam Pelajaran</h2>
          <p className="text-xs text-muted-foreground">Klik baris jam pelajaran untuk melihat catatan pencatatan guru ampu</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-status-hadir/30 bg-badge-aktif px-3 py-1 text-xs font-medium text-badge-aktif-foreground">
          <span className="size-1.5 animate-pulse rounded-full bg-status-hadir" aria-hidden="true" />
          Live Update
        </span>
      </div>

      {!data.hariSekolah && <PesanKosong teks="Tanggal ini bukan hari sekolah. Tidak ada jadwal pelajaran." />}
      {data.hariSekolah && data.sesi.length === 0 && <PesanKosong teks="Tidak ada jadwal pelajaran pada tanggal ini." />}

      {data.sesi.length > 0 && (
        <>
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/60 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <th className="rounded-l-lg px-3 py-3">Jam &amp; Waktu</th>
                  <th className="px-3 py-3">Mata Pelajaran</th>
                  <th className="px-3 py-3">Guru Ampu</th>
                  <th className="px-3 py-3">Waktu Input</th>
                  <th className="rounded-r-lg px-3 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.sesi.map((s) => (
                  <tr
                    key={s.idJadwal}
                    onClick={() => onPilih(s.idJadwal)}
                    className={cn('cursor-pointer border-b last:border-0 hover:bg-muted/50', s.idJadwal === idTerpilih && 'bg-badge-aktif/40')}
                  >
                    <td className="px-3 py-3">
                      <button type="button" className="text-left font-semibold" aria-pressed={s.idJadwal === idTerpilih}>
                        {labelJamKe(s)}
                      </button>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {s.mulai} – {s.selesai}
                      </p>
                    </td>
                    <td className="px-3 py-3 font-semibold">{s.mapel}</td>
                    <td className="px-3 py-3">{s.guru}</td>
                    <td className="px-3 py-3 text-muted-foreground tabular-nums">{s.waktuInput ? `${formatJam(s.waktuInput)} WIB` : 'Menunggu'}</td>
                    <td className="px-3 py-3">
                      <BadgeKehadiran status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5 lg:hidden">
            {data.sesi.map((s) => (
              <ItemSesi key={s.idJadwal} sesi={s} terpilih={s.idJadwal === idTerpilih} onPilih={() => onPilih(s.idJadwal)} />
            ))}
          </div>
        </>
      )}

      {terpilih && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs">
          <p className="min-w-0 flex-1 text-muted-foreground" aria-live="polite">
            {detailSesi(terpilih, data)}
          </p>
          <Link to="/orang-tua/riwayat" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
            Riwayat <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}
    </section>
  )
}

function PesanKosong({ teks }: { teks: string }) {
  return <p className="rounded-xl bg-muted/60 p-6 text-center text-sm text-muted-foreground">{teks}</p>
}
