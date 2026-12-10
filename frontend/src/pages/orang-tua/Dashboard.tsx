import { useCallback, useEffect, useState } from 'react'
import { CircleCheck, Clock } from 'lucide-react'
import { KartuStatistik } from '@/components/bersama/KartuStatistik'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { StatusKehadiranBadge } from '@/components/bersama/StatusKehadiranBadge'
import { GantiAnak, PemilihAnak } from '@/components/layout/PemilihAnak'
import { usePolling } from '@/hooks/usePolling'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { formatPersen, formatTanggalPanjang } from '@/lib/format'
import { formatTanggalBerhari, namaBulan, tanggalHariIni } from '@/lib/tanggal'
import { ambilAktivitas, ambilDashboard, type Aktivitas, type DashboardOrangTua, type PresensiHarian } from '@/services/portalOrangTuaService'
import { BadgeKehadiran } from './bersama/BadgeKehadiran'
import { MenungguAnak } from './bersama/MenungguAnak'
import { TombolAjukanIzin } from './bersama/TombolAjukanIzin'
import { KartuNotifikasi } from './dashboard/KartuNotifikasi'
import { KartuPerJam } from './dashboard/KartuPerJam'
import { LABEL_TINDAK_LANJUT, totalHadir } from './dashboard/ringkasan'

const INTERVAL_POLLING_MS = 30_000

/** Badge besar di kartu "Status hari ini". */
function BadgeHariIni({ hari }: { hari: PresensiHarian }) {
  if (hari.statusHarian) return <BadgeKehadiran status={hari.statusHarian} className="px-3 py-1 text-sm" />
  const label = hari.hariSekolah ? 'Menunggu' : 'Libur'
  return <StatusKehadiranBadge status="MENUNGGU" label={label} className="px-3 py-1 text-sm" />
}

function keteranganHariIni(hari: PresensiHarian): string {
  if (!hari.hariSekolah) return 'Hari ini bukan hari sekolah'
  return `${hari.jumlahTercatat} dari ${hari.jumlahSesi} jam pelajaran sudah diabsen`
}

function keteranganTerlambat(data: DashboardOrangTua): string {
  const { batasMasuk, tindakLanjut } = data.keterlambatan
  if (!tindakLanjut) return `batas masuk ${batasMasuk}`
  return `batas masuk ${batasMasuk} · ${LABEL_TINDAK_LANJUT[tindakLanjut]}`
}

export default function DashboardOrangTua() {
  const { anak } = useAnakTerpilih()
  const idMurid = anak?.id ?? null
  const [data, setData] = useState<DashboardOrangTua | null>(null)
  const [aktivitas, setAktivitas] = useState<Aktivitas[] | null>(null)
  const [error, setError] = useState('')

  // Saat berganti anak, kosongkan data lama agar tidak tampil sebagai data anak baru.
  useEffect(() => {
    setData(null)
    setAktivitas(null)
  }, [idMurid])

  const muat = useCallback(async () => {
    if (idMurid === null) return
    try {
      const [dashboard, daftarAktivitas] = await Promise.all([ambilDashboard(idMurid), ambilAktivitas(idMurid)])
      setData(dashboard)
      setAktivitas(daftarAktivitas)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat dashboard.'))
    }
  }, [idMurid])

  usePolling(muat, INTERVAL_POLLING_MS, idMurid !== null)

  if (!anak) return <MenungguAnak />

  const namaDepan = anak.nama.split(' ')[0]
  const r = data?.ringkasanBulan
  const namaBulanIni = data ? namaBulan(data.bulan).split(' ')[0] : ''

  return (
    <>
      <div className="hidden lg:block">
        <PageHeader
          judul={`Kehadiran ${namaDepan} hari ini`}
          subjudul={formatTanggalPanjang()}
          aksi={
            <div className="flex items-center gap-3">
              <PemilihAnak />
              <TombolAjukanIzin />
            </div>
          }
        />
      </div>

      {/* Di HP judul halaman sudah ada di bar hijau, jadi bagian atas berisi nama anak dan tombol ganti anak. */}
      <div className="mb-4 flex items-start justify-between gap-3 lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{anak.nama}</p>
          <p className="text-xs text-muted-foreground">
            Kelas {anak.kelas} · {formatTanggalBerhari(tanggalHariIni())}
          </p>
        </div>
        <GantiAnak className="mt-1 shrink-0" />
      </div>

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <div className="col-span-2 lg:col-span-1">
          <KartuStatistik
            label="Status hari ini"
            nilai={data ? '' : null}
            isi={data && <BadgeHariIni hari={data.hariIni} />}
            keterangan={data ? keteranganHariIni(data.hariIni) : undefined}
            ikon={CircleCheck}
            warna="hijau"
          />
        </div>
        <KartuStatistik
          label={`Kehadiran ${namaBulanIni}`}
          nilai={r ? (r.persenHadir === null ? '–' : formatPersen(r.persenHadir)) : null}
          keterangan={r && `${totalHadir(r)} hadir · ${r.izin + r.sakit} izin/sakit · ${r.alfa} alfa`}
          ikon={CircleCheck}
          warna="hijau"
        />
        <KartuStatistik
          label="Terlambat bulan ini"
          nilai={data ? String(data.keterlambatan.jumlahBulanIni) : null}
          keterangan={data ? keteranganTerlambat(data) : undefined}
          ikon={Clock}
          warna="oranye"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <KartuPerJam hari={data?.hariIni ?? null} kelas={anak.kelas} />
        <KartuNotifikasi data={aktivitas} className="hidden lg:block" />
      </div>

      <TombolAjukanIzin label="Ajukan izin / sakit" variant="outline" className="mt-4 h-11 w-full lg:hidden" />
    </>
  )
}
