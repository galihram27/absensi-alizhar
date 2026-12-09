import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { TriangleAlert } from 'lucide-react'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { usePolling } from '@/hooks/usePolling'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { formatJamAtauRelatif } from '@/lib/format'
import { ambilDashboard, type DashboardAdmin } from '@/services/dashboardAdminService'
import { KartuAksesCepat } from './dashboard/KartuAksesCepat'
import { KartuAktivitas } from './dashboard/KartuAktivitas'
import { KartuKehadiran } from './dashboard/KartuKehadiran'

// "Live Update" di mockup = muat ulang tiap 60 detik (tanpa WebSocket).
const INTERVAL_MUAT_ULANG_MS = 60_000

export default function DashboardAdmin() {
  const { user } = useAuth()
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
      <PageHeader judul="Dashboard Admin" subjudul={`Selamat Datang kembali, ${user?.nama ?? ''}!`} tampilkanTanggal />

      {error && !data && (
        <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error}
          <Button variant="outline" size="sm" onClick={() => void muat()}>
            Coba lagi
          </Button>
        </div>
      )}

      {sinkronGagal && (
        // TODO(desain): status sinkronisasi gagal belum punya tempat di mockup (Pertanyaan Terbuka #2).
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl bg-badge-bahaya p-4 text-sm text-badge-bahaya-foreground">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            Sinkronisasi terakhir gagal ({formatJamAtauRelatif(sinkronGagal.waktu)}). {sinkronGagal.pesan}{' '}
            <Link to="/admin/data" className="font-semibold underline">
              Buka Pengelolaan Data
            </Link>
          </span>
        </div>
      )}

      {/* grid-cols-1 (= minmax(0,1fr)) agar kolom tidak melebar mengikuti teks panjang di layar HP. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <KartuKehadiran daftar={data?.kehadiranPerJenjang ?? null} />
          <KartuAktivitas daftar={data?.aktivitasTerbaru ?? null} />
        </div>
        <KartuAksesCepat />
      </div>
    </>
  )
}
