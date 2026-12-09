import { useCallback, useState } from 'react'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { usePolling } from '@/hooks/usePolling'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { formatTanggalPanjang } from '@/lib/format'
import { ambilDashboard, type DashboardGuru } from '@/services/guruAmpuService'
import { KartuDaftarSesi } from './bersama/KartuDaftarSesi'
import { KartuRekapKehadiran } from './dashboard/KartuRekapKehadiran'
import { KpiDashboard } from './dashboard/KpiDashboard'

// Halaman "hari ini" guru dimuat ulang tiap 30 detik agar status sesi ikut berubah (PLAN.md Keputusan default #6).
const INTERVAL_MUAT_ULANG_MS = 30_000

export default function DashboardGuru() {
  const { user } = useAuth()
  const tahunAjaran = useTahunAjaran()
  const [data, setData] = useState<DashboardGuru | null>(null)
  const [error, setError] = useState('')

  const muat = useCallback(async () => {
    try {
      setData(await ambilDashboard())
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat dashboard.'))
    }
  }, [])
  usePolling(muat, INTERVAL_MUAT_ULANG_MS)

  const nama = user?.nama ?? ''
  const subjudulJadwal = tahunAjaran ? `${formatTanggalPanjang()} • ${tahunAjaran.label.replace('T.A.', 'TA')}` : formatTanggalPanjang()

  return (
    <>
      <PageHeader
        eyebrow="Portal Akademik"
        konteks={nama}
        judul="Dashboard Guru Ampu"
        subjudul={`Selamat datang kembali, ${nama}! Kelola presensi mata pelajaran hari ini.`}
        tampilkanTanggal
      />

      {error && !data && (
        <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error}
          <Button variant="outline" size="sm" onClick={() => void muat()}>
            Coba lagi
          </Button>
        </div>
      )}

      <KpiDashboard data={data} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <KartuDaftarSesi
          judul="Jadwal Pelajaran Hari Ini"
          subjudul={subjudulJadwal}
          sesi={data?.sesiHariIni ?? null}
          hariIni={data?.tanggal ?? ''}
          pesanKosong="Tidak ada jadwal mengajar hari ini."
          tampilkanNomorSesi
        />
        <KartuRekapKehadiran rekap={data?.rekapPekan ?? null} hariIni={data?.tanggal ?? ''} mapel={user?.guru?.mapel ?? []} />
      </div>
    </>
  )
}
