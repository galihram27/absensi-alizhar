import { Paperclip } from 'lucide-react'
import { formatWaktuRelatif } from '@/lib/format'
import { formatTanggalSingkat } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import type { BarisAktivitas, BarisIzin, BarisKeterlambatan, Halaman } from '@/services/laporanService'
import { kelasBaris, KerangkaTabelLaporan } from './KerangkaTabelLaporan'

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
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', WARNA_PEMBINAAN[b.statusPembinaan])}>{b.labelPembinaan}</span>
          </td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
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
            <span className="inline-flex items-center gap-1.5">
              {z.labelJenis}
              {z.adaLampiran && <Paperclip className="size-3.5 text-muted-foreground" aria-label="Ada lampiran" />}
            </span>
          </td>
          <td className="px-4 py-3.5 whitespace-nowrap">
            {z.tanggalMulai === z.tanggalSelesai
              ? formatTanggalSingkat(z.tanggalMulai)
              : `${formatTanggalSingkat(z.tanggalMulai)} – ${formatTanggalSingkat(z.tanggalSelesai)}`}
          </td>
          <td className="px-4 py-3.5 text-muted-foreground">{z.orangTua}</td>
          <td className="px-4 py-3.5">
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', WARNA_STATUS_IZIN[z.status])}>{z.labelStatus}</span>
            {z.verifikator && <p className="mt-1 text-xs text-muted-foreground">oleh {z.verifikator}</p>}
          </td>
        </tr>
      ))}
    </KerangkaTabelLaporan>
  )
}
