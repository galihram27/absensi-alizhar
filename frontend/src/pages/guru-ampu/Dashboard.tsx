import { useCallback, useState } from 'react'
import { CalendarDays, CircleCheck, FileText, Users } from 'lucide-react'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { KartuStatistik } from '@/components/bersama/KartuStatistik'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { usePolling } from '@/hooks/usePolling'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { formatPersen, formatTanggalPanjang } from '@/lib/format'
import { ambilDashboard, type DashboardGuru } from '@/services/guruAmpuService'
import { daftarIzinWali, type DaftarIzinWali } from '@/services/izinService'
import { KartuJadwalHariIni } from './dashboard/KartuJadwalHariIni'
import { KartuPerluTindakan } from './dashboard/KartuPerluTindakan'

// Halaman "hari ini" guru dimuat ulang tiap 30 detik agar status sesi ikut berubah (PLAN.md Keputusan default #6).
const INTERVAL_MUAT_ULANG_MS = 30_000
const JUMLAH_IZIN_DITAMPILKAN = 5

/** "Selamat pagi/siang/sore/malam" menurut jam Asia/Jakarta. */
function sapaan(): string {
  const jam = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  if (jam < 11) return 'Selamat pagi'
  if (jam < 15) return 'Selamat siang'
  if (jam < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export default function DashboardGuru() {
  const { user } = useAuth()
  const tahunAjaran = useTahunAjaran()
  const [data, setData] = useState<DashboardGuru | null>(null)
  const [izin, setIzin] = useState<DaftarIzinWali | null>(null)
  const [error, setError] = useState('')
  const waliKelas = user?.isWaliKelas === true

  const muat = useCallback(async () => {
    try {
      setData(await ambilDashboard())
      // Izin menunggu hanya relevan untuk wali kelas; memakai endpoint verifikasi izin yang sudah ada.
      if (waliKelas) setIzin(await daftarIzinWali('MENUNGGU', 1, JUMLAH_IZIN_DITAMPILKAN))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat dashboard.'))
    }
  }, [waliKelas])
  usePolling(muat, INTERVAL_MUAT_ULANG_MS)

  const subjudul = tahunAjaran?.pekanKe ? `${formatTanggalPanjang()} · Pekan ke-${tahunAjaran.pekanKe}` : formatTanggalPanjang()

  return (
    <>
      <PageHeader judul={`${sapaan()}, ${user?.nama ?? ''}`} subjudul={subjudul} />

      {error && !data && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <div className="mb-4 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
        <KartuStatistik
          label="Sesi hari ini"
          nilai={data ? String(data.ringkasanHariIni.total) : null}
          keterangan={data ? `${data.ringkasanHariIni.selesai} sudah diabsen` : undefined}
          ikon={CalendarDays}
          warna="biru"
        />
        {waliKelas ? (
          <KartuStatistik
            label="Izin menunggu verifikasi"
            nilai={izin ? String(izin.perStatus.MENUNGGU) : null}
            keterangan={izin ? `Kelas perwalian ${izin.kelas.join(', ')}` : undefined}
            ikon={FileText}
            warna="kuning"
          />
        ) : (
          <KartuStatistik
            label="Kelas diampu"
            nilai={data ? `${data.kelasDiampu.jumlahRombel} rombel` : null}
            keterangan={data ? `${data.kelasDiampu.jumlahSiswa.toLocaleString('id-ID')} siswa` : undefined}
            ikon={Users}
            warna="kuning"
          />
        )}
        {/* TODO(desain): desain menampilkan kehadiran kelas perwalian; data yang tersedia = kehadiran sesi guru ini pekan ini. */}
        <KartuStatistik
          label="Kehadiran sesi Anda pekan ini"
          nilai={data ? (data.rekapPekan.persenHadir === null ? '–' : formatPersen(data.rekapPekan.persenHadir)) : null}
          keterangan={data ? `${data.rekapPekan.alfa} alfa` : undefined}
          ikon={CircleCheck}
          warna="hijau"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <KartuJadwalHariIni sesi={data?.sesiHariIni ?? null} hariIni={data?.tanggal ?? ''} />
        <KartuPerluTindakan belumDiisi={data?.absensiBelumDiisi ?? null} hariIni={data?.tanggal ?? ''} izinMenunggu={izin?.data ?? []} />
      </div>
    </>
  )
}
