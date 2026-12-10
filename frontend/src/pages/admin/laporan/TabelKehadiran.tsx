import { Download, Loader2 } from 'lucide-react'
import { formatPersen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Halaman, RekapRombel } from '@/services/laporanService'
import { KartuLaporanHP, KerangkaTabelLaporan } from './KerangkaTabelLaporan'

const KOLOM = [
  { judul: 'Rombel' },
  { judul: 'Siswa' },
  { judul: 'Hadir' },
  { judul: 'Izin / Sakit', rataKanan: true },
  { judul: 'Terlambat', rataKanan: true },
  { judul: 'Alfa', rataKanan: true },
  { judul: 'Aksi', rataKanan: true },
]

type Props = {
  hasil: Halaman<RekapRombel> | null
  memuat: boolean
  error: string
  keteranganPeriode: string
  /** Id kelas yang rinciannya sedang diunduh. */
  mengunduhRincian: number | null
  onUnduhRincian: (rombel: RekapRombel) => void
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
}

/** Tabel "Rekap per rombel". */
export function TabelKehadiran(props: Props) {
  const { hasil } = props

  return (
    <KerangkaTabelLaporan
      judul="Rekap per rombel"
      keterangan={props.keteranganPeriode}
      chip={hasil ? `${hasil.total} rombel` : undefined}
      kolom={KOLOM}
      hasil={hasil}
      jumlahBaris={hasil?.data.length ?? 0}
      memuat={props.memuat}
      error={props.error}
      satuan="rombel"
      onGantiHalaman={props.onGantiHalaman}
      onCobaLagi={props.onCobaLagi}
      kartuHP={hasil?.data.map((r) => (
        <KartuLaporanHP key={r.idKelas}>
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">
              {r.namaKelas} <span className="font-normal text-muted-foreground">· {r.jumlahSiswa} siswa</span>
            </p>
            <TombolUnduhRincian rombel={r} mengunduhRincian={props.mengunduhRincian} onUnduhRincian={props.onUnduhRincian} />
          </div>
          <PersenHadir persen={r.persenHadir} />
          <p className="text-xs text-muted-foreground">
            Izin/Sakit <span className="text-foreground">{r.izin + r.sakit}</span> · Terlambat <AngkaTerlambat rombel={r} /> · Alfa{' '}
            <span className="text-foreground">{r.alfa}</span>
          </p>
        </KartuLaporanHP>
      ))}
    >
      {hasil?.data.map((r) => (
        <tr key={r.idKelas} className="whitespace-nowrap">
          <td className="px-5 py-3 font-semibold">{r.namaKelas}</td>
          <td className="px-5 py-3 tabular-nums">{r.jumlahSiswa}</td>
          <td className="px-5 py-3">
            <PersenHadir persen={r.persenHadir} />
          </td>
          <td className="px-5 py-3 text-right tabular-nums">{r.izin + r.sakit}</td>
          <td className="px-5 py-3 text-right tabular-nums">
            <AngkaTerlambat rombel={r} />
          </td>
          <td className="px-5 py-3 text-right tabular-nums">{r.alfa}</td>
          <td className="px-5 py-3 text-right">
            <TombolUnduhRincian rombel={r} mengunduhRincian={props.mengunduhRincian} onUnduhRincian={props.onUnduhRincian} />
          </td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
  )
}

/** Keterlambatan yang tinggi (aturan backend) diberi warna oranye agar menonjol. */
function AngkaTerlambat({ rombel }: { rombel: RekapRombel }) {
  return <span className={cn(rombel.terlambatTinggi ? 'font-semibold text-status-terlambat' : 'text-foreground')}>{rombel.terlambat}</span>
}

type PropsUnduh = {
  rombel: RekapRombel
  mengunduhRincian: number | null
  onUnduhRincian: (rombel: RekapRombel) => void
}

/** Mengunduh rincian per siswa (Excel) untuk satu rombel. */
function TombolUnduhRincian({ rombel, mengunduhRincian, onUnduhRincian }: PropsUnduh) {
  return (
    <button
      type="button"
      onClick={() => onUnduhRincian(rombel)}
      disabled={mengunduhRincian !== null}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-60"
      title="Unduh rincian per siswa (Excel)"
    >
      {mengunduhRincian === rombel.idKelas ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
      Rincian
    </button>
  )
}

function PersenHadir({ persen }: { persen: number | null }) {
  if (persen === null) return <span className="text-muted-foreground">Belum ada data</span>
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 w-28 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: `${persen}%` }} />
      </div>
      <span className="tabular-nums">{formatPersen(persen)}</span>
    </div>
  )
}
