import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { CalendarX2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { ambilDashboard, type SesiGuru } from '@/services/guruAmpuService'

/**
 * Sesi yang dibuka dari menu "Absensi Pelajaran":
 * sesi yang sudah mulai tapi belum diabsen → sesi berikutnya → sesi terakhir yang sudah selesai.
 */
function sesiTerdekat(sesiHariIni: SesiGuru[]): SesiGuru | null {
  const belumDiabsen = sesiHariIni.find((s) => s.status === 'BELUM_DIABSEN')
  if (belumDiabsen) return belumDiabsen
  const berikutnya = sesiHariIni.find((s) => s.status === 'MENUNGGU')
  if (berikutnya) return berikutnya
  return sesiHariIni.at(-1) ?? null
}

/** Rute /guru/absensi: langsung diarahkan ke sesi terdekat hari ini. */
export default function PilihSesiAbsensi() {
  const [sesi, setSesi] = useState<SesiGuru | null | undefined>(undefined)
  const [error, setError] = useState('')

  useEffect(() => {
    ambilDashboard()
      .then((data) => setSesi(sesiTerdekat(data.sesiHariIni)))
      .catch((err: unknown) => setError(getErrorMessage(err, 'Gagal memuat jadwal hari ini.')))
  }, [])

  if (sesi) return <Navigate to={`/guru/absensi/${sesi.idJadwal}?tanggal=${sesi.tanggal}`} replace />

  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
        {error}
      </p>
    )
  }

  if (sesi === undefined) {
    return (
      <div className="flex justify-center py-20" role="status" aria-label="Memuat">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <section className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-16 text-center shadow-xs">
      <CalendarX2 className="size-12 text-muted-foreground opacity-60" />
      <h1 className="text-xl font-bold">Tidak ada jadwal mengajar hari ini</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        Absensi pelajaran hanya dapat diisi pada hari sesi berlangsung. Lihat jadwal pekan ini atau riwayat absensi yang sudah tersimpan.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link to="/guru/jadwal">Lihat Jadwal Mengajar</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/guru/riwayat">Riwayat Absensi</Link>
        </Button>
      </div>
    </section>
  )
}
