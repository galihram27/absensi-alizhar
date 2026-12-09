import { useCallback, useEffect, useState } from 'react'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { usePolling } from '@/hooks/usePolling'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { ambilAktivitas, ambilDashboard, type Aktivitas, type DashboardOrangTua } from '@/services/portalOrangTuaService'
import { MenungguAnak } from './bersama/MenungguAnak'
import { TombolAjukanIzin } from './bersama/TombolAjukanIzin'
import { AksesCepat } from './dashboard/AksesCepat'
import { AktivitasTerbaru } from './dashboard/AktivitasTerbaru'
import { KartuPresensiHariIni } from './dashboard/KartuPresensiHariIni'
import { KpiDashboard } from './dashboard/KpiDashboard'
import { RingkasanMobile } from './dashboard/RingkasanMobile'

const INTERVAL_POLLING_MS = 30_000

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

  return (
    <>
      <PageHeader
        eyebrow="Portal Orang Tua / Dashboard Utama"
        judul="Dashboard Orang Tua"
        subjudul="Pantau status kehadiran ananda secara real-time, jadwal pelajaran hari ini, dan ringkasan presensi"
        aksi={
          <>
            <ChipTanggal />
            <TombolAjukanIzin label="Ajukan Izin / Sakit" className="hidden lg:inline-flex" />
          </>
        }
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <RingkasanMobile data={data} />
      <KpiDashboard data={data} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <KartuPresensiHariIni hari={data?.hariIni ?? null} kelas={anak.kelas} />
        <div className="space-y-6">
          <AksesCepat />
          <AktivitasTerbaru data={aktivitas} />
        </div>
      </div>
    </>
  )
}
