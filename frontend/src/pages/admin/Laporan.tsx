import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { awalBulanIni, formatTanggalSingkat, tanggalHariIni } from '@/lib/tanggal'
import { daftarKelas, type Kelas } from '@/services/dataSekolahService'
import {
  daftar,
  unduh,
  unduhRincian,
  type BarisAktivitas,
  type BarisIzin,
  type BarisKeterlambatan,
  type FilterLaporan,
  type FormatEkspor,
  type Halaman,
  type RekapRombel,
  type TipeLaporan,
} from '@/services/laporanService'
import { KartuFilterLaporan, LABEL_TIPE, type FilterLayar } from './laporan/KartuFilterLaporan'
import { TabelKehadiran } from './laporan/TabelKehadiran'
import { TabelAktivitas, TabelIzin, TabelKeterlambatan } from './laporan/TabelLaporanLain'

const BARIS_PER_HALAMAN = 10
const TIPE_VALID: TipeLaporan[] = ['kehadiran', 'keterlambatan', 'aktivitas', 'izin']

type HasilLaporan =
  | { tipe: 'kehadiran'; data: Halaman<RekapRombel> }
  | { tipe: 'keterlambatan'; data: Halaman<BarisKeterlambatan> }
  | { tipe: 'aktivitas'; data: Halaman<BarisAktivitas> }
  | { tipe: 'izin'; data: Halaman<BarisIzin> }

/** Filter yang sedang diterapkan dibaca dari URL (default: bulan berjalan, semua kelas). */
function bacaFilterDariUrl(params: URLSearchParams): FilterLayar {
  const tipe = params.get('tipe') as TipeLaporan | null
  return {
    tipe: tipe && TIPE_VALID.includes(tipe) ? tipe : 'kehadiran',
    kelas: params.get('kelas') ?? 'semua',
    dari: params.get('dari') ?? awalBulanIni(),
    sampai: params.get('sampai') ?? tanggalHariIni(),
    cari: params.get('cari') ?? '',
  }
}

/** Ubah pilihan di layar menjadi parameter API (kelas "t-8" → tingkat, "k-12" → idKelas). */
function keFilterApi(f: FilterLayar): FilterLaporan {
  const hasil: FilterLaporan = { dari: f.dari, sampai: f.sampai }
  if (f.tipe !== 'aktivitas' && f.kelas.startsWith('t-')) hasil.tingkat = Number(f.kelas.slice(2))
  if (f.tipe !== 'aktivitas' && f.kelas.startsWith('k-')) hasil.idKelas = Number(f.kelas.slice(2))
  if (f.tipe !== 'kehadiran' && f.cari.trim()) hasil.search = f.cari.trim()
  return hasil
}

function namaFilterKelas(f: FilterLayar, semuaKelas: Kelas[]): string {
  if (f.tipe === 'aktivitas') return 'Semua pengguna'
  if (f.kelas.startsWith('t-')) return `Seluruh kelas ${f.kelas.slice(2)}`
  if (f.kelas.startsWith('k-')) {
    const kelas = semuaKelas.find((k) => k.id === Number(f.kelas.slice(2)))
    return kelas ? `Kelas ${kelas.namaKelas}` : 'Kelas terpilih'
  }
  return 'Semua kelas'
}

export default function Laporan() {
  const [searchParams, setSearchParams] = useSearchParams()
  const diterapkan = bacaFilterDariUrl(searchParams)

  const [draf, setDraf] = useState<FilterLayar>(diterapkan)
  const [semuaKelas, setSemuaKelas] = useState<Kelas[]>([])
  const [halaman, setHalaman] = useState(1)
  const [hasil, setHasil] = useState<HasilLaporan | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState('')
  const [mengunduh, setMengunduh] = useState<FormatEkspor | null>(null)
  const [mengunduhRincian, setMengunduhRincian] = useState<number | null>(null)

  // Kunci teks filter yang diterapkan, supaya efek pemuatan hanya berjalan saat filter benar-benar berubah.
  const kunciFilter = searchParams.toString()

  useEffect(() => {
    daftarKelas()
      .then(setSemuaKelas)
      .catch(() => setSemuaKelas([]))
  }, [])

  // Saat URL berubah (mis. tombol Kembali di browser), samakan isi form & mulai dari halaman 1.
  useEffect(() => {
    setDraf(bacaFilterDariUrl(new URLSearchParams(kunciFilter)))
    setHalaman(1)
  }, [kunciFilter])

  const muat = useCallback(async () => {
    const filter = bacaFilterDariUrl(new URLSearchParams(kunciFilter))
    setMemuat(true)
    setError('')
    try {
      const data = await daftar<never>(filter.tipe, keFilterApi(filter), halaman, BARIS_PER_HALAMAN)
      setHasil({ tipe: filter.tipe, data } as HasilLaporan)
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat laporan.'))
    } finally {
      setMemuat(false)
    }
  }, [kunciFilter, halaman])

  useEffect(() => {
    void muat()
  }, [muat])

  function tampilkan() {
    if (!draf.dari || !draf.sampai) return toast.error('Rentang tanggal wajib diisi.')
    if (draf.dari > draf.sampai) return toast.error('Tanggal mulai tidak boleh setelah tanggal selesai.')
    const params: Record<string, string> = { tipe: draf.tipe, dari: draf.dari, sampai: draf.sampai, kelas: draf.kelas }
    if (draf.cari.trim()) params.cari = draf.cari.trim()
    setSearchParams(params)
  }

  async function unduhLaporan(format: FormatEkspor) {
    setMengunduh(format)
    try {
      await unduh(diterapkan.tipe, keFilterApi(diterapkan), format)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh laporan.'))
    } finally {
      setMengunduh(null)
    }
  }

  async function unduhRincianRombel(rombel: RekapRombel) {
    setMengunduhRincian(rombel.idKelas)
    try {
      await unduhRincian(rombel.idKelas, keFilterApi(diterapkan), 'xlsx')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh rincian.'))
    } finally {
      setMengunduhRincian(null)
    }
  }

  const keteranganPeriode = `${formatTanggalSingkat(diterapkan.dari)} – ${formatTanggalSingkat(diterapkan.sampai)} · ${namaFilterKelas(diterapkan, semuaKelas)}`
  // Tampilkan tabel sesuai tipe yang DITERAPKAN (bukan yang baru dipilih di form).
  const hasilTipeIni = hasil?.tipe === diterapkan.tipe ? hasil : null
  const propsTabel = {
    memuat,
    error,
    keteranganPeriode,
    onGantiHalaman: setHalaman,
    onCobaLagi: () => void muat(),
  }

  return (
    <>
      <PageHeader
        judul="Laporan"
        subjudul="Rekap kehadiran dan keterlambatan untuk periode tertentu."
        aksi={
          <div className="flex gap-2.5">
            <TombolUnduh format="pdf" label="PDF" mengunduh={mengunduh} onUnduh={(f) => void unduhLaporan(f)} />
            <TombolUnduh format="xlsx" label="Excel" mengunduh={mengunduh} onUnduh={(f) => void unduhLaporan(f)} />
          </div>
        }
      />

      <KartuFilterLaporan draf={draf} onUbahDraf={setDraf} semuaKelas={semuaKelas} onTampilkan={tampilkan} />

      {draf.tipe !== diterapkan.tipe && (
        <p className="mb-3 text-xs text-muted-foreground">
          Tekan <strong>Tampilkan</strong> untuk melihat laporan {LABEL_TIPE[draf.tipe].toLowerCase()}.
        </p>
      )}

      {diterapkan.tipe === 'kehadiran' && (
        <TabelKehadiran
          {...propsTabel}
          hasil={hasilTipeIni?.tipe === 'kehadiran' ? hasilTipeIni.data : null}
          mengunduhRincian={mengunduhRincian}
          onUnduhRincian={(r) => void unduhRincianRombel(r)}
        />
      )}
      {diterapkan.tipe === 'keterlambatan' && (
        <TabelKeterlambatan {...propsTabel} hasil={hasilTipeIni?.tipe === 'keterlambatan' ? hasilTipeIni.data : null} />
      )}
      {diterapkan.tipe === 'aktivitas' && <TabelAktivitas {...propsTabel} hasil={hasilTipeIni?.tipe === 'aktivitas' ? hasilTipeIni.data : null} />}
      {diterapkan.tipe === 'izin' && <TabelIzin {...propsTabel} hasil={hasilTipeIni?.tipe === 'izin' ? hasilTipeIni.data : null} />}
    </>
  )
}

type PropsUnduh = {
  format: FormatEkspor
  label: string
  mengunduh: FormatEkspor | null
  onUnduh: (format: FormatEkspor) => void
}

/** Tombol unduh laporan yang sedang ditampilkan (PDF/Excel). */
function TombolUnduh({ format, label, mengunduh, onUnduh }: PropsUnduh) {
  return (
    <Button variant="outline" className="h-10 rounded-[10px] bg-card" onClick={() => onUnduh(format)} disabled={mengunduh !== null}>
      {mengunduh === format ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
      {label}
    </Button>
  )
}
