import { Paperclip } from 'lucide-react'
import { formatWaktuRelatif } from '@/lib/format'
import { formatTanggalSingkat } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { BarisAktivitas, BarisIzin, BarisKeterlambatan, Halaman } from '@/services/laporanService'
import { KartuLaporanHP, kelasBaris, KerangkaTabelLaporan } from './KerangkaTabelLaporan'

// TODO(desain): tabel Keterlambatan, Aktivitas Sistem, dan Pengajuan Izin belum ada di mockup;
// mengikuti gaya tabel "Pratinjau Rekapitulasi Per Rombel".

type PropsDasar<T> = {
  hasil: Halaman<T> | null
  memuat: boolean
  error: string
  keteranganPeriode: string
  onGantiHalaman: (page: number) => void
  onCobaLagi: () => void
}

function nomorAwal(hasil: Halaman<unknown> | null): number {
  return hasil ? (hasil.page - 1) * hasil.limit : 0
}

const WARNA_PEMBINAAN: Record<BarisKeterlambatan['statusPembinaan'], string> = {
  SEDANG: 'bg-badge-peringatan text-badge-peringatan-foreground',
  SELESAI_MANUAL: 'bg-badge-aktif text-badge-aktif-foreground',
  SELESAI_OTOMATIS: 'bg-badge-aktif text-badge-aktif-foreground',
}

export function TabelKeterlambatan(props: PropsDasar<BarisKeterlambatan>) {
  const { hasil } = props
  return (
    <KerangkaTabelLaporan
      judul="Daftar Keterlambatan Siswa"
      keterangan={props.keteranganPeriode}
      chip={hasil ? `Total: ${hasil.total} Catatan` : undefined}
      kolom={[{ judul: 'No' }, { judul: 'Tanggal & Jam Tiba' }, { judul: 'Siswa' }, { judul: 'Kelas' }, { judul: 'Guru Piket' }, { judul: 'Pembinaan' }]}
      hasil={hasil}
      jumlahBaris={hasil?.data.length ?? 0}
      memuat={props.memuat}
      error={props.error}
      satuan="catatan"
      onGantiHalaman={props.onGantiHalaman}
      onCobaLagi={props.onCobaLagi}
      kartuHP={hasil?.data.map((b) => (
        <KartuLaporanHP key={b.id}>
          <div className="space-y-1">
            <BadgePembinaan baris={b} />
            <p className="font-semibold">{b.nama}</p>
            <p className="text-xs text-muted-foreground">
              NIS: {b.nis} • {b.kelas}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Tiba {formatTanggalSingkat(b.tanggal)} • <span className="font-medium text-destructive">{b.jamDatang} WIB</span>
          </p>
          <p className="text-xs text-muted-foreground">Guru piket: {b.guruPiket}</p>
        </KartuLaporanHP>
      ))}
    >
      {hasil?.data.map((b, i) => (
        <tr key={b.id} className={kelasBaris(i)}>
          <td className="px-4 py-3.5 text-muted-foreground">{String(nomorAwal(hasil) + i + 1).padStart(2, '0')}</td>
          <td className="px-4 py-3.5">
            {formatTanggalSingkat(b.tanggal)} • <span className="font-medium text-destructive">{b.jamDatang} WIB</span>
          </td>
          <td className="px-4 py-3.5">
            <p className="font-semibold">{b.nama}</p>
            <p className="text-xs text-muted-foreground">NIS: {b.nis}</p>
          </td>
          <td className="px-4 py-3.5">{b.kelas}</td>
          <td className="px-4 py-3.5 text-muted-foreground">{b.guruPiket}</td>
          <td className="px-4 py-3.5">
            <BadgePembinaan baris={b} />
          </td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
  )
}

function BadgePembinaan({ baris }: { baris: BarisKeterlambatan }) {
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', WARNA_PEMBINAAN[baris.statusPembinaan])}>
      {baris.labelPembinaan}
    </span>
  )
}

export function TabelAktivitas(props: PropsDasar<BarisAktivitas>) {
  const { hasil } = props
  return (
    <KerangkaTabelLaporan
      judul="Log Aktivitas Sistem"
      keterangan={props.keteranganPeriode}
      chip={hasil ? `Total: ${hasil.total} Aktivitas` : undefined}
      kolom={[{ judul: 'No' }, { judul: 'Waktu' }, { judul: 'Pelaku' }, { judul: 'Jenis' }, { judul: 'Deskripsi' }]}
      hasil={hasil}
      jumlahBaris={hasil?.data.length ?? 0}
      memuat={props.memuat}
      error={props.error}
      satuan="aktivitas"
      onGantiHalaman={props.onGantiHalaman}
      onCobaLagi={props.onCobaLagi}
      kartuHP={hasil?.data.map((a) => (
        <KartuLaporanHP key={a.id}>
          <div className="flex items-start justify-between gap-3">
            <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-medium">{a.labelJenis}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{formatWaktuRelatif(a.waktu)}</span>
          </div>
          <p>{a.deskripsi}</p>
          <p className="text-xs text-muted-foreground">Oleh {a.pelaku}</p>
        </KartuLaporanHP>
      ))}
    >
      {hasil?.data.map((a, i) => (
        <tr key={a.id} className={kelasBaris(i)}>
          <td className="px-4 py-3.5 text-muted-foreground">{String(nomorAwal(hasil) + i + 1).padStart(2, '0')}</td>
          <td className="px-4 py-3.5 whitespace-nowrap text-muted-foreground">{formatWaktuRelatif(a.waktu)}</td>
          <td className="px-4 py-3.5 font-medium">{a.pelaku}</td>
          <td className="px-4 py-3.5">
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium whitespace-nowrap">{a.labelJenis}</span>
          </td>
          <td className="px-4 py-3.5">{a.deskripsi}</td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
  )
}

const WARNA_STATUS_IZIN: Record<BarisIzin['status'], string> = {
  MENUNGGU: 'bg-badge-peringatan text-badge-peringatan-foreground',
  DISETUJUI: 'bg-badge-aktif text-badge-aktif-foreground',
  DITOLAK: 'bg-badge-bahaya text-badge-bahaya-foreground',
}

export function TabelIzin(props: PropsDasar<BarisIzin>) {
  const { hasil } = props
  return (
    <KerangkaTabelLaporan
      judul="Daftar Pengajuan Izin & Sakit"
      keterangan={props.keteranganPeriode}
      chip={hasil ? `Total: ${hasil.total} Pengajuan` : undefined}
      kolom={[{ judul: 'No' }, { judul: 'Siswa' }, { judul: 'Jenis' }, { judul: 'Tanggal Izin' }, { judul: 'Orang Tua' }, { judul: 'Status' }]}
      hasil={hasil}
      jumlahBaris={hasil?.data.length ?? 0}
      memuat={props.memuat}
      error={props.error}
      satuan="pengajuan"
      onGantiHalaman={props.onGantiHalaman}
      onCobaLagi={props.onCobaLagi}
      kartuHP={hasil?.data.map((z) => (
        <KartuLaporanHP key={z.id}>
          <div className="space-y-1">
            <BadgeStatusIzin baris={z} />
            <p className="font-semibold">{z.nama}</p>
            <p className="text-xs text-muted-foreground">
              NIS: {z.nis} • {z.kelas}
            </p>
          </div>
          <p>
            <JenisIzin baris={z} /> • <span className="text-muted-foreground">{tanggalIzin(z)}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Orang tua: {z.orangTua}
            {z.verifikator && <> • Diverifikasi oleh {z.verifikator}</>}
          </p>
        </KartuLaporanHP>
      ))}
    >
      {hasil?.data.map((z, i) => (
        <tr key={z.id} className={kelasBaris(i)}>
          <td className="px-4 py-3.5 text-muted-foreground">{String(nomorAwal(hasil) + i + 1).padStart(2, '0')}</td>
          <td className="px-4 py-3.5">
            <p className="font-semibold">{z.nama}</p>
            <p className="text-xs text-muted-foreground">
              NIS: {z.nis} • {z.kelas}
            </p>
          </td>
          <td className="px-4 py-3.5">
            <JenisIzin baris={z} />
          </td>
          <td className="px-4 py-3.5 whitespace-nowrap">
            {tanggalIzin(z)}
          </td>
          <td className="px-4 py-3.5 text-muted-foreground">{z.orangTua}</td>
          <td className="px-4 py-3.5">
            <BadgeStatusIzin baris={z} />
            {z.verifikator && <p className="mt-1 text-xs text-muted-foreground">oleh {z.verifikator}</p>}
          </td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
  )
}

function BadgeStatusIzin({ baris }: { baris: BarisIzin }) {
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', WARNA_STATUS_IZIN[baris.status])}>
      {baris.labelStatus}
    </span>
  )
}

function JenisIzin({ baris }: { baris: BarisIzin }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {baris.labelJenis}
      {baris.adaLampiran && <Paperclip className="size-3.5 text-muted-foreground" aria-label="Ada lampiran" />}
    </span>
  )
}

function tanggalIzin(baris: BarisIzin): string {
  if (baris.tanggalMulai === baris.tanggalSelesai) return formatTanggalSingkat(baris.tanggalMulai)
  return `${formatTanggalSingkat(baris.tanggalMulai)} – ${formatTanggalSingkat(baris.tanggalSelesai)}`
}
