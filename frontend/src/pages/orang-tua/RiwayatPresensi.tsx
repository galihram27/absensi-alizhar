import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CalendarDays } from 'lucide-react'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { PemilihAnak } from '@/components/layout/PemilihAnak'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { daftarBulanTerakhir, formatTanggalBerhari, namaBulan } from '@/lib/tanggal'
import { ambilRincianHarian, ambilRiwayat, type HariRiwayat, type PresensiHarian, type RiwayatAnak } from '@/services/portalOrangTuaService'
import { KartuMurid } from './bersama/KartuMurid'
import { MenungguAnak } from './bersama/MenungguAnak'
import { TombolAjukanIzin } from './bersama/TombolAjukanIzin'
import { DaftarRiwayat, type FilterStatus } from './riwayat/DaftarRiwayat'
import { KpiRiwayat } from './riwayat/KpiRiwayat'
import { RincianHarian } from './riwayat/RincianHarian'

const JUMLAH_BULAN_PILIHAN = 12
const POLA_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/

/** Filter status & pencarian dilakukan di browser karena satu bulan paling banyak ±23 hari sekolah. */
function saringHari(hari: HariRiwayat[], filter: FilterStatus, cari: string): HariRiwayat[] {
  const kataKunci = cari.trim().toLowerCase()
  return hari.filter((h) => {
    if (filter !== 'SEMUA' && h.status !== filter) return false
    if (!kataKunci) return true
    const teks = `${formatTanggalBerhari(h.tanggal)} ${h.ringkasanJam}`.toLowerCase()
    return teks.includes(kataKunci)
  })
}

export default function RiwayatPresensi() {
  const { anak } = useAnakTerpilih()
  const idMurid = anak?.id ?? null
  const pilihanBulan = daftarBulanTerakhir(JUMLAH_BULAN_PILIHAN)
  const [params, setParams] = useSearchParams()
  const bulanUrl = params.get('bulan') ?? ''
  const bulan = POLA_BULAN.test(bulanUrl) ? bulanUrl : pilihanBulan[0]!

  const [data, setData] = useState<RiwayatAnak | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<FilterStatus>('SEMUA')
  const [cari, setCari] = useState('')
  const [tanggalTerpilih, setTanggalTerpilih] = useState<string | null>(null)
  const [rincian, setRincian] = useState<PresensiHarian | null>(null)
  const [errorRincian, setErrorRincian] = useState('')
  const panelRincian = useRef<HTMLElement>(null)

  const muat = useCallback(async () => {
    if (idMurid === null) return
    setData(null)
    setTanggalTerpilih(null)
    try {
      const hasil = await ambilRiwayat(idMurid, bulan)
      setData(hasil)
      // Hari terbaru langsung terpilih agar panel rincian tidak kosong.
      setTanggalTerpilih(hasil.hari[0]?.tanggal ?? null)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat riwayat presensi.'))
    }
  }, [idMurid, bulan])

  useEffect(() => {
    void muat()
  }, [muat])

  useEffect(() => {
    if (idMurid === null || tanggalTerpilih === null) return
    let aktif = true
    setRincian(null)
    setErrorRincian('')
    ambilRincianHarian(idMurid, tanggalTerpilih)
      .then((hasil) => aktif && setRincian(hasil))
      .catch((err) => aktif && setErrorRincian(getErrorMessage(err, 'Gagal memuat rincian hari ini.')))
    return () => {
      aktif = false
    }
  }, [idMurid, tanggalTerpilih])

  function pilihHari(tanggal: string) {
    setTanggalTerpilih(tanggal)
    // Di layar kecil panel rincian ada di bawah daftar, jadi digulir agar terlihat.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      panelRincian.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  if (!anak) return <MenungguAnak />

  const hariTersaring = data ? saringHari(data.hari, filter, cari) : null

  return (
    <>
      <PageHeader
        judul="Riwayat Presensi"
        subjudul={`Rekap kehadiran harian, waktu tiba di gerbang, dan rincian jam pelajaran ananda ${anak.nama} (${anak.kelas})`}
        aksi={
          <>
            <PemilihAnak />
            <Select value={bulan} onValueChange={(v) => setParams({ bulan: v })}>
              <SelectTrigger aria-label="Periode bulan" className="h-10 min-w-48 rounded-lg bg-card data-[size=default]:h-10">
                <CalendarDays className="size-4 text-primary" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" sideOffset={6} className="max-h-80 rounded-xl">
                {pilihanBulan.map((b) => (
                  <SelectItem key={b} value={b}>
                    {namaBulan(b)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <TombolAjukanIzin className="hidden lg:inline-flex" />
          </>
        }
      />

      <KartuMurid murid={anak} className="mb-4 lg:hidden" />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <KpiRiwayat ringkasan={data?.ringkasan ?? null} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <DaftarRiwayat
          bulan={bulan}
          hari={hariTersaring}
          jumlahSemua={data?.hari.length ?? 0}
          filter={filter}
          onFilter={setFilter}
          cari={cari}
          onCari={setCari}
          tanggalTerpilih={tanggalTerpilih}
          onPilih={pilihHari}
        />
        <RincianHarian ref={panelRincian} tanggal={tanggalTerpilih} rincian={rincian} error={errorRincian} />
      </div>
    </>
  )
}
