import { Download, Loader2 } from 'lucide-react'
import { formatPersen } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Halaman, RekapRombel } from '@/services/laporanService'
import { KartuLaporanHP, kelasBaris, KerangkaTabelLaporan } from './KerangkaTabelLaporan'

const KOLOM = [
  { judul: 'No' },
  { judul: 'Kelas / Rombel' },
  { judul: 'Jumlah Siswa' },
  { judul: 'Hadir (%)' },
  { judul: 'Izin / Sakit' },
  { judul: 'Terlambat' },
  { judul: 'Alfa' },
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

/** "8B" → "Kelas 8–B", seperti mockup. */
function namaRombel(r: RekapRombel): string {
  return `Kelas ${r.tingkat}–${r.namaKelas.slice(String(r.tingkat).length)}`
}

/** Tabel "Pratinjau Rekapitulasi Per Rombel". */
export function TabelKehadiran(props: Props) {
  const { hasil } = props
  const nomorAwal = hasil ? (hasil.page - 1) * hasil.limit : 0

  return (
    <KerangkaTabelLaporan
      judul="Pratinjau Rekapitulasi Per Rombel"
      keterangan={props.keteranganPeriode}
      chip={hasil ? `Total: ${hasil.total} Rombel` : undefined}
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
            <p className="font-semibold">{namaRombel(r)}</p>
            <span className="text-xs text-muted-foreground">{r.jumlahSiswa} Siswa</span>
          </div>
          <PersenHadir persen={r.persenHadir} />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>
              Izin/Sakit: <ChipKasus jumlah={r.izin + r.sakit} warna="peringatan" />
            </span>
            <span>
              Terlambat:{' '}
              {r.terlambatTinggi ? <ChipKasus jumlah={r.terlambat} warna="bahaya" /> : <span className="text-foreground">{r.terlambat} Kasus</span>}
            </span>
            <span>
              Alfa: <span className="text-foreground">{r.alfa}</span>
            </span>
          </p>
          <TombolUnduhRincian rombel={r} mengunduhRincian={props.mengunduhRincian} onUnduhRincian={props.onUnduhRincian} lebarPenuh />
        </KartuLaporanHP>
      ))}
    >
      {/* Isi sel tidak dipatah ke baris baru (mis. "Kelas 7–A"); di HP tabel cukup digeser ke samping. */}
      {hasil?.data.map((r, i) => (
        <tr key={r.idKelas} className={cn(kelasBaris(i), 'whitespace-nowrap')}>
          <td className="px-4 py-3.5 text-muted-foreground">{String(nomorAwal + i + 1).padStart(2, '0')}</td>
          <td className="px-4 py-3.5 font-semibold">{namaRombel(r)}</td>
          <td className="px-4 py-3.5 text-muted-foreground">{r.jumlahSiswa} Siswa</td>
          <td className="px-4 py-3.5">
            <PersenHadir persen={r.persenHadir} />
          </td>
          <td className="px-4 py-3.5">
            <ChipKasus jumlah={r.izin + r.sakit} warna="peringatan" />
          </td>
          <td className="px-4 py-3.5">
            {r.terlambatTinggi ? <ChipKasus jumlah={r.terlambat} warna="bahaya" /> : <span className="text-muted-foreground">{r.terlambat} Kasus</span>}
          </td>
          <td className="px-4 py-3.5">{r.alfa}</td>
          <td className="px-4 py-3.5 text-right">
            <TombolUnduhRincian rombel={r} mengunduhRincian={props.mengunduhRincian} onUnduhRincian={props.onUnduhRincian} />
          </td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
  )
}

type PropsUnduh = {
  rombel: RekapRombel
  mengunduhRincian: number | null
  onUnduhRincian: (rombel: RekapRombel) => void
  /** Di kartu HP tombol selebar kartu agar mudah ditekan. */
  lebarPenuh?: boolean
}

function TombolUnduhRincian({ rombel, mengunduhRincian, onUnduhRincian, lebarPenuh = false }: PropsUnduh) {
  return (
    <button
      type="button"
      onClick={() => onUnduhRincian(rombel)}
      disabled={mengunduhRincian !== null}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg bg-badge-aktif px-3 py-1.5 text-xs font-semibold text-badge-aktif-foreground hover:bg-badge-aktif/70 disabled:opacity-60',
        lebarPenuh && 'w-full justify-center py-2',
      )}
    >
      {mengunduhRincian === rombel.idKelas ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
      Unduh Rincian
    </button>
  )
}

function PersenHadir({ persen }: { persen: number | null }) {
  if (persen === null) return <span className="text-muted-foreground">Belum ada data</span>
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 rounded-full bg-badge-aktif px-2 py-0.5 text-center text-xs font-semibold text-badge-aktif-foreground">
        {formatPersen(persen)}
      </span>
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: `${persen}%` }} />
      </div>
    </div>
  )
}

function ChipKasus({ jumlah, warna }: { jumlah: number; warna: 'peringatan' | 'bahaya' }) {
  return (
    <span
      className={cn(
        'rounded-md px-2 py-0.5 text-xs font-medium',
        warna === 'peringatan' ? 'bg-badge-peringatan text-badge-peringatan-foreground' : 'bg-badge-bahaya text-badge-bahaya-foreground',
      )}
    >
      {jumlah} Kasus
    </span>
  )
}
