import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { TriangleAlert } from 'lucide-react'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { usePolling } from '@/hooks/usePolling'
import { getErrorMessage } from '@/lib/api'
import { formatJamAtauRelatif, formatTanggalPanjang } from '@/lib/format'
import { ambilDashboard, type DashboardAdmin } from '@/services/dashboardAdminService'
import { KartuAktivitas } from './dashboard/KartuAktivitas'
import { KartuKehadiranTingkat } from './dashboard/KartuKehadiranTingkat'
import { KartuPintasan } from './dashboard/KartuPintasan'
import { RingkasanStatistik } from './dashboard/RingkasanStatistik'

// Data dashboard dimuat ulang tiap 60 detik (tanpa WebSocket).
const INTERVAL_MUAT_ULANG_MS = 60_000

export default function DashboardAdmin() {
  const [data, setData] = useState<DashboardAdmin | null>(null)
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

  const sinkronGagal = data?.sinkronisasiTerakhir?.status === 'GAGAL' ? data.sinkronisasiTerakhir : null

  return (
    <>
      <PageHeader judul="Dashboard" subjudul={formatTanggalPanjang(data?.tanggal ?? new Date())} />

      {error && !data && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error}
          <Button variant="outline" size="sm" onClick={() => void muat()}>
            Coba lagi
          </Button>
        </div>
      )}

      {sinkronGagal && (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-xl bg-badge-bahaya p-4 text-sm text-badge-bahaya-foreground">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            Sinkronisasi terakhir gagal ({formatJamAtauRelatif(sinkronGagal.waktu)}). {sinkronGagal.pesan}{' '}
            <Link to="/admin/data" className="font-semibold underline">
              Buka Data Siswa
            </Link>
          </span>
        </div>
      )}

      <RingkasanStatistik data={data} />

      {/* grid-cols-1 (= minmax(0,1fr)) agar kolom tidak melebar mengikuti teks panjang di layar HP. */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <KartuKehadiranTingkat daftar={data?.kehadiranPerJenjang ?? null} />
        <KartuPintasan />
      </div>

      <div className="mt-4">
        <KartuAktivitas daftar={data?.aktivitasTerbaru ?? null} />
      </div>
    </>
  )
}
