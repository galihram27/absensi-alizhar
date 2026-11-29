import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Download, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { formatWaktuRelatif } from '@/lib/format'
import {
  daftarKelas,
  daftarMurid,
  eksporMurid,
  sinkronisasiTerakhir,
  type DaftarMurid,
  type FilterStatus,
  type Kelas,
  type LogSinkronisasi,
} from '@/services/dataSekolahService'
import { DialogDetailSiswa } from './pengelolaan-data/DialogDetailSiswa'
import { DialogSinkronisasi } from './pengelolaan-data/DialogSinkronisasi'
import { PemilihRombel } from './pengelolaan-data/PemilihRombel'
import { TabelSiswa } from './pengelolaan-data/TabelSiswa'

const SISWA_PER_HALAMAN = 20
const JEDA_PENCARIAN_MS = 300

/** Tingkat dari URL (?tingkat=8); nilai tidak valid kembali ke 7. */
function bacaTingkat(nilai: string | null): number {
  const angka = Number(nilai)
  return [7, 8, 9].includes(angka) ? angka : 7
}

export default function PengelolaanData() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tingkat = bacaTingkat(searchParams.get('tingkat'))
  const rombel = searchParams.get('rombel') ?? 'A'
  const tahunAjaran = useTahunAjaran()

  const [kelasTingkatIni, setKelasTingkatIni] = useState<Kelas[] | null>(null)
  const [pencarian, setPencarian] = useState('')
  const [pencarianAktif, setPencarianAktif] = useState('')
  const [status, setStatus] = useState<FilterStatus>('semua')
  const [halaman, setHalaman] = useState(1)
  const [hasil, setHasil] = useState<DaftarMurid | null>(null)
  const [memuatSiswa, setMemuatSiswa] = useState(true)
  const [errorSiswa, setErrorSiswa] = useState('')
  const [sinkronTerakhir, setSinkronTerakhir] = useState<LogSinkronisasi | null>(null)
  const [dialogSinkronTerbuka, setDialogSinkronTerbuka] = useState(false)
  const [idMuridDetail, setIdMuridDetail] = useState<number | null>(null)
  const [mengekspor, setMengekspor] = useState(false)

  const kelasTerpilih = kelasTingkatIni?.find((k) => k.rombel === rombel) ?? kelasTingkatIni?.[0] ?? null

  // Tombol "Sinkronisasi Data" di Dashboard membuka halaman ini dengan ?sinkron=1.
  useEffect(() => {
    if (searchParams.get('sinkron') === '1') {
      setDialogSinkronTerbuka(true)
      const tanpaSinkron = new URLSearchParams(searchParams)
      tanpaSinkron.delete('sinkron')
      setSearchParams(tanpaSinkron, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const muatKelas = useCallback(async () => {
    try {
      setKelasTingkatIni(await daftarKelas(tingkat))
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal memuat daftar rombel.'))
    }
  }, [tingkat])

  useEffect(() => {
    setKelasTingkatIni(null)
    void muatKelas()
  }, [muatKelas])

  const muatSinkronTerakhir = useCallback(async () => {
    setSinkronTerakhir(await sinkronisasiTerakhir().catch(() => null))
  }, [])

  useEffect(() => {
    void muatSinkronTerakhir()
  }, [muatSinkronTerakhir])

  // Tunda pencarian sebentar supaya tidak memanggil API di setiap ketikan.
  useEffect(() => {
    const id = window.setTimeout(() => setPencarianAktif(pencarian.trim()), JEDA_PENCARIAN_MS)
    return () => window.clearTimeout(id)
  }, [pencarian])

  // Ganti rombel/filter → kembali ke halaman 1.
  useEffect(() => {
    setHalaman(1)
  }, [kelasTerpilih?.id, pencarianAktif, status])

  const idKelas = kelasTerpilih?.id ?? null
  const muatSiswa = useCallback(async () => {
    if (idKelas === null) return
    setMemuatSiswa(true)
    setErrorSiswa('')
    try {
      setHasil(await daftarMurid(idKelas, { search: pencarianAktif, status }, halaman, SISWA_PER_HALAMAN))
    } catch (err) {
      setErrorSiswa(getErrorMessage(err, 'Gagal memuat daftar siswa.'))
    } finally {
      setMemuatSiswa(false)
    }
  }, [idKelas, pencarianAktif, status, halaman])

  useEffect(() => {
    void muatSiswa()
  }, [muatSiswa])

  function gantiTingkat(tingkatBaru: number) {
    setSearchParams({ tingkat: String(tingkatBaru), rombel: 'A' })
  }

  function gantiRombel(rombelBaru: string) {
    setSearchParams({ tingkat: String(tingkat), rombel: rombelBaru })
  }

  async function ekspor() {
    if (idKelas === null) return
    setMengekspor(true)
    try {
      await eksporMurid(idKelas, { search: pencarianAktif, status })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengekspor data.'))
    } finally {
      setMengekspor(false)
    }
  }

  function setelahSinkronisasi() {
    void muatSinkronTerakhir()
    void muatKelas()
    void muatSiswa()
  }

  return (
    <>
      <PageHeader
        eyebrow="Data Induk Akademik"
        konteks={tahunAjaran ? `T.A. ${tahunAjaran.nama}` : undefined}
        judul="Pengelolaan Data Siswa"
        subjudul="Kelola data induk peserta didik per jenjang dan rombongan belajar"
        aksi={
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <ChipTanggal className="bg-muted text-xs shadow-none" />
              <Button variant="outline" className="h-11 rounded-xl bg-card" onClick={() => void ekspor()} disabled={mengekspor || idKelas === null}>
                {mengekspor ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                Export Data
              </Button>
              {/* Mockup: "+ Tambah Siswa Baru". Diganti karena murid selalu dari data sekolah. TODO(desain) */}
              <Button className="h-11 rounded-xl" onClick={() => setDialogSinkronTerbuka(true)}>
                <RefreshCw className="size-4" />
                Sinkronisasi Data
              </Button>
            </div>
            <InfoSinkronTerakhir log={sinkronTerakhir} />
          </div>
        }
      />

      <PemilihRombel
        tingkat={tingkat}
        daftarKelas={kelasTingkatIni}
        kelasTerpilih={kelasTerpilih}
        onGantiTingkat={gantiTingkat}
        onGantiRombel={gantiRombel}
      />

      <TabelSiswa
        hasil={hasil}
        memuat={memuatSiswa}
        error={errorSiswa}
        pencarian={pencarian}
        status={status}
        onCari={setPencarian}
        onGantiStatus={setStatus}
        onGantiHalaman={setHalaman}
        onLihat={setIdMuridDetail}
        onCobaLagi={() => void muatSiswa()}
      />

      <DialogDetailSiswa idMurid={idMuridDetail} onTutup={() => setIdMuridDetail(null)} />
      <DialogSinkronisasi
        terbuka={dialogSinkronTerbuka}
        onTutup={() => setDialogSinkronTerbuka(false)}
        onSelesai={setelahSinkronisasi}
      />
    </>
  )
}

const LABEL_STATUS_SINKRON: Record<LogSinkronisasi['status'], string> = {
  SUKSES: 'Berhasil',
  GAGAL: 'Gagal',
  BERJALAN: 'Berjalan',
}

// TODO(desain): posisi info sinkronisasi terakhir belum ada di mockup.
function InfoSinkronTerakhir({ log }: { log: LogSinkronisasi | null }) {
  if (!log) return null
  const waktu = log.waktuSelesai ?? log.waktuMulai
  const warna = log.status === 'GAGAL' ? 'font-medium text-destructive' : 'text-muted-foreground'
  return (
    <p className={`text-xs ${warna}`}>
      Sinkronisasi terakhir: {formatWaktuRelatif(waktu)} • {LABEL_STATUS_SINKRON[log.status]}
    </p>
  )
}
