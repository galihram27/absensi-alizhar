import { useEffect, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { DialogKerangka } from '@/components/bersama/DialogKerangka'
import { StatusKehadiranBadge } from '@/components/bersama/StatusKehadiranBadge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getErrorMessage } from '@/lib/api'
import { formatPersen, formatRentangJam, formatTanggalPanjang } from '@/lib/format'
import { detailRiwayat, type DetailRiwayat, type SesiRiwayat } from '@/services/guruAmpuService'

type Props = {
  /** null = dialog tertutup. */
  sesi: SesiRiwayat | null
  onTutup: () => void
}

// TODO(desain): dialog detail riwayat belum ada di mockup.
export function DialogDetailSesi({ sesi, onTutup }: Props) {
  const [detail, setDetail] = useState<DetailRiwayat | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!sesi) return
    let aktif = true
    setDetail(null)
    setError('')
    detailRiwayat(sesi.idJadwal, sesi.tanggal)
      .then((hasil) => aktif && setDetail(hasil))
      .catch((err: unknown) => aktif && setError(getErrorMessage(err, 'Gagal memuat detail sesi.')))
    return () => {
      aktif = false
    }
  }, [sesi])

  const deskripsi = sesi
    ? `${sesi.namaMapel}, ${formatTanggalPanjang(`${sesi.tanggal}T00:00:00+07:00`)} ${formatRentangJam(sesi.jamMulai, sesi.jamSelesai)}`
    : ''

  return (
    <DialogKerangka
      terbuka={sesi !== null}
      onTutup={onTutup}
      judul={sesi ? `Detail Presensi Kelas ${sesi.namaKelas}` : ''}
      deskripsi={deskripsi}
      ikon={
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-badge-aktif text-primary">
          <ClipboardList className="size-5" />
        </span>
      }
      infoKepala={detail && <RingkasanRekap rekap={detail.rekap} />}
      footer={
        <Button variant="secondary" className="ml-auto" onClick={onTutup}>
          Tutup
        </Button>
      }
    >
      {error && <p className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}
      {!detail && !error && <Skeleton className="h-64 rounded-xl" />}
      {detail && (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <th className="py-2 pr-3">No</th>
              <th className="py-2 pr-3">NIS</th>
              <th className="py-2 pr-3">Nama Siswa</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {detail.murid.map((m, i) => (
              <tr key={m.idMurid} className="border-b last:border-0">
                <td className="py-2 pr-3 text-muted-foreground">{String(i + 1).padStart(2, '0')}</td>
                <td className="py-2 pr-3 text-[13px] tabular-nums">{m.nis}</td>
                <td className="py-2 pr-3 font-medium">{m.nama}</td>
                <td className="py-2">
                  <StatusKehadiranBadge status={m.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </DialogKerangka>
  )
}

function RingkasanRekap({ rekap }: { rekap: DetailRiwayat['rekap'] }) {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>
        Hadir <strong className="text-foreground">{rekap.hadir}</strong>
        {rekap.persenHadir !== null && ` (${formatPersen(rekap.persenHadir)})`}
      </span>
      <span>
        Izin <strong className="text-foreground">{rekap.izin}</strong>
      </span>
      <span>
        Sakit <strong className="text-foreground">{rekap.sakit}</strong>
      </span>
      <span>
        Alfa <strong className="text-foreground">{rekap.alfa}</strong>
      </span>
    </p>
  )
}
