import { useCallback, useEffect, useState } from 'react'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { formatTanggalPanjang, LABEL_HARI } from '@/lib/format'
import { ambilJadwal, type FilterJadwal as FilterApi, type Hari, type JadwalGuru } from '@/services/guruAmpuService'
import { KartuDaftarSesi } from './bersama/KartuDaftarSesi'
import { FilterJadwal, SEMUA, type NilaiFilter } from './jadwal/FilterJadwal'
import { KpiJadwal } from './jadwal/KpiJadwal'

const INTERVAL_MUAT_ULANG_MS = 30_000
const HARI_DARI_INDEKS: (Hari | null)[] = [null, 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', null]

/** Hari sekolah untuk hari ini (Asia/Jakarta); null di Sabtu/Minggu. */
function hariSekolahIni(): Hari | null {
  const namaHari = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(new Date())
  const indeks = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(namaHari)
  return HARI_DARI_INDEKS[indeks] ?? null
}

function keFilterApi(nilai: NilaiFilter): FilterApi {
  return {
    hari: nilai.hari === SEMUA ? undefined : nilai.hari,
    idKelas: nilai.idKelas === SEMUA ? undefined : Number(nilai.idKelas),
    idMapel: nilai.idMapel === SEMUA ? undefined : Number(nilai.idMapel),
  }
}

export default function JadwalMengajar() {
  const { user } = useAuth()
  const tahunAjaran = useTahunAjaran()
  const hariIni = hariSekolahIni()
  // Awalnya menampilkan hari ini; di akhir pekan langsung "Semua Hari".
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

  return (
    <>
      <PageHeader
        eyebrow={tahunAjaran ? `Tahun Akademik ${tahunAjaran.nama}` : 'Tahun Akademik'}
        konteks={tahunAjaran ? `Semester ${tahunAjaran.semester === 'GANJIL' ? 'Ganjil' : 'Genap'}` : undefined}
        judul="Jadwal Mengajar Mingguan"
        subjudul={user?.nama}
        tampilkanTanggal
      />

      {error && (
        <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          {error}
          <Button variant="outline" size="sm" onClick={() => void muat()}>
            Coba lagi
          </Button>
        </div>
      )}

      <KpiJadwal data={data} />

      <FilterJadwal nilai={filter} onChange={setFilter} hariIni={hariIni} opsiKelas={data?.opsiKelas ?? []} opsiMapel={data?.opsiMapel ?? []} />

      <KartuDaftarSesi
        judul={judulDaftar(filter.hari, hariIni)}
        subjudul={subjudulDaftar(filter.hari, data)}
        sesi={data?.sesi ?? null}
        hariIni={data?.tanggal ?? ''}
        pesanKosong="Tidak ada jadwal mengajar untuk filter ini."
        tampilkanHari={filter.hari === SEMUA}
      />
    </>
  )
}

function judulDaftar(hari: NilaiFilter['hari'], hariIni: Hari | null): string {
  if (hari === SEMUA) return 'Jadwal Mengajar Pekan Ini'
  if (hari === hariIni) return 'Jadwal Pelajaran Hari Ini'
  return `Jadwal Pelajaran Hari ${LABEL_HARI[hari]}`
}

/** Tanggal hari terpilih pada pekan berjalan, diambil dari sesi pertama hasil API. */
function subjudulDaftar(hari: NilaiFilter['hari'], data: JadwalGuru | null): string {
  if (hari === SEMUA) return 'Senin – Jum\'at pekan berjalan'
  const tanggalSesi = data?.sesi[0]?.tanggal
  return tanggalSesi ? formatTanggalPanjang(`${tanggalSesi}T00:00:00+07:00`) : LABEL_HARI[hari]
}
