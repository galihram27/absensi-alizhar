import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { PemilihAnak } from '@/components/layout/PemilihAnak'
import { Skeleton } from '@/components/ui/skeleton'
import { usePolling } from '@/hooks/usePolling'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { tanggalHariIni } from '@/lib/tanggal'
import { ambilKehadiran, type KehadiranAnak } from '@/services/portalOrangTuaService'
import { MenungguAnak } from './bersama/MenungguAnak'
import { TombolAjukanIzin } from './bersama/TombolAjukanIzin'
import { BarisMurid } from './kehadiran/BarisMurid'
import { KartuLogGerbang, KartuTindakLanjutCepat, KartuVerifikasiDuaJalur } from './kehadiran/KartuSamping'
import { PemilihTanggal } from './kehadiran/PemilihTanggal'
import { TabelPresensi } from './kehadiran/TabelPresensi'

const INTERVAL_POLLING_MS = 30_000
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/

export default function KehadiranPresensi() {
  const { anak } = useAnakTerpilih()
  const idMurid = anak?.id ?? null
  const [params, setParams] = useSearchParams()
  const tanggalUrl = params.get('tanggal') ?? ''
  const tanggal = POLA_TANGGAL.test(tanggalUrl) ? tanggalUrl : tanggalHariIni()

  const [data, setData] = useState<KehadiranAnak | null>(null)
  const [error, setError] = useState('')
  const [idTerpilih, setIdTerpilih] = useState<number | null>(null)

  useEffect(() => {
    setData(null)
    setIdTerpilih(null)
  }, [idMurid, tanggal])

  const muat = useCallback(async () => {
    if (idMurid === null) return
    try {
      const hasil = await ambilKehadiran(idMurid, tanggal)
      setData(hasil)
      // Baris pertama terpilih otomatis agar detail di bawah tabel langsung terisi.
      setIdTerpilih((id) => id ?? hasil.sesi[0]?.idJadwal ?? null)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data kehadiran.'))
    }
  }, [idMurid, tanggal])

  // Hanya data hari ini yang bisa berubah, jadi polling hanya berjalan untuk tanggal hari ini.
  const hariIni = tanggal === tanggalHariIni()
  usePolling(muat, INTERVAL_POLLING_MS, idMurid !== null && hariIni)
  useEffect(() => {
    if (!hariIni) void muat()
  }, [hariIni, muat])

  function gantiTanggal(baru: string) {
    setParams(baru === tanggalHariIni() ? {} : { tanggal: baru })
  }

  if (!anak) return <MenungguAnak />

  return (
    <>
      <PageHeader
        judul="Kehadiran & Presensi Siswa"
        subjudul="Pantau presensi real-time per jam pelajaran, waktu kedatangan gerbang, dan kesesuaian data kelas"
        aksiDiBawah
        aksi={
          <>
            <PemilihAnak />
            <PemilihTanggal tanggal={tanggal} onUbah={gantiTanggal} />
            <TombolAjukanIzin className="hidden lg:inline-flex" />
          </>
        }
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      {!data && !error && <Skeleton className="h-96 rounded-xl" />}
      {data && (
        <>
          <BarisMurid data={data} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <TabelPresensi data={data} idTerpilih={idTerpilih} onPilih={setIdTerpilih} />
            <div className="space-y-6">
              <KartuLogGerbang data={data} />
              <KartuVerifikasiDuaJalur data={data} />
              <KartuTindakLanjutCepat />
            </div>
          </div>
        </>
      )}
    </>
  )
}
