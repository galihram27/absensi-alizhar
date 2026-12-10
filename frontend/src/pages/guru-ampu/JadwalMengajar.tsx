import { useCallback, useEffect, useState } from 'react'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { getErrorMessage } from '@/lib/api'
import { formatTanggalSingkat, tambahHari } from '@/lib/tanggal'
import { ambilJadwal, type FilterJadwal as FilterApi, type Hari, type JadwalGuru } from '@/services/guruAmpuService'
import { PilihanKelasMapel, SEMUA, TabHari, type NilaiFilter } from './jadwal/FilterJadwal'
import { TabelJadwal } from './jadwal/TabelJadwal'

const INTERVAL_MUAT_ULANG_MS = 30_000
const HARI_DARI_INDEKS: (Hari | null)[] = [null, 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', null]

/** Hari sekolah untuk hari ini (Asia/Jakarta); null di Sabtu/Minggu. */
function hariSekolahIni(): Hari | null {
  const namaHari = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(new Date())
  const indeks = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(namaHari)
  return HARI_DARI_INDEKS[indeks] ?? null
}

/** "07 Des 2026 – 11 Des 2026": Senin s.d. Jumat pekan yang memuat tanggal (YYYY-MM-DD) ini. */
function rentangPekan(tanggal: string): string {
  const hariKe = new Date(`${tanggal}T00:00:00Z`).getUTCDay() // 0 = Minggu
  const mundurKeSenin = hariKe === 0 ? -6 : 1 - hariKe
  const senin = tambahHari(tanggal, mundurKeSenin)
  return `${formatTanggalSingkat(senin)} – ${formatTanggalSingkat(tambahHari(senin, 4))}`
}

function keFilterApi(nilai: NilaiFilter): FilterApi {
  return {
    hari: nilai.hari === SEMUA ? undefined : nilai.hari,
    idKelas: nilai.idKelas === SEMUA ? undefined : Number(nilai.idKelas),
    idMapel: nilai.idMapel === SEMUA ? undefined : Number(nilai.idMapel),
  }
}

// TODO(desain): tombol pekan sebelumnya/berikutnya di desain belum didukung backend; jadwal selalu pekan berjalan.
export default function JadwalMengajar() {
  const tahunAjaran = useTahunAjaran()
  const hariIni = hariSekolahIni()
  // Awalnya menampilkan hari ini; di akhir pekan langsung "Semua hari".
  const [filter, setFilter] = useState<NilaiFilter>({ hari: hariIni ?? SEMUA, idKelas: SEMUA, idMapel: SEMUA })
  const [data, setData] = useState<JadwalGuru | null>(null)
  const [error, setError] = useState('')

  const muat = useCallback(async () => {
    try {
      setData(await ambilJadwal(keFilterApi(filter)))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat jadwal mengajar.'))
    }
  }, [filter])

  // Muat saat filter berubah, lalu ulangi tiap 30 detik agar status sesi tetap terbaru.
  useEffect(() => {
    void muat()
    const id = window.setInterval(() => void muat(), INTERVAL_MUAT_ULANG_MS)
    return () => window.clearInterval(id)
  }, [muat])

  const bagianSubjudul = []
  if (tahunAjaran?.pekanKe) bagianSubjudul.push(`Pekan ke-${tahunAjaran.pekanKe}`)
  if (data) bagianSubjudul.push(rentangPekan(data.tanggal))

  return (
    <>
      <PageHeader
        judul="Jadwal Mengajar"
        subjudul={bagianSubjudul.join(' · ') || undefined}
        aksi={<PilihanKelasMapel nilai={filter} onChange={setFilter} opsiKelas={data?.opsiKelas ?? []} opsiMapel={data?.opsiMapel ?? []} />}
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <Kartu tanpaPadding className="overflow-hidden">
        <TabHari nilai={filter} onChange={setFilter} />
        <TabelJadwal sesi={data?.sesi ?? null} hariIni={data?.tanggal ?? ''} tampilkanHari={filter.hari === SEMUA} />
      </Kartu>
    </>
  )
}
