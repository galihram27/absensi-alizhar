import { useCallback, useEffect, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { awalBulanIni, tanggalHariIni } from '@/lib/tanggal'
import {
  daftarRiwayat,
  unduhPresensiSesi,
  unduhRiwayat,
  type DaftarRiwayat,
  type FilterRiwayat as FilterApi,
  type FormatEkspor,
  type SesiRiwayat,
} from '@/services/guruAmpuService'
import { DialogDetailSesi } from './riwayat/DialogDetailSesi'
import { FilterRiwayat, SEMUA_KELAS, type FilterLayar } from './riwayat/FilterRiwayat'
import { kunciSesi, TabelRiwayat } from './riwayat/TabelRiwayat'

const JUMLAH_PER_HALAMAN = 10

function filterAwal(): FilterLayar {
  return { dari: awalBulanIni(), sampai: tanggalHariIni(), idKelas: SEMUA_KELAS }
}

function keFilterApi(filter: FilterLayar): FilterApi {
  return {
    dari: filter.dari,
    sampai: filter.sampai,
    idKelas: filter.idKelas === SEMUA_KELAS ? undefined : Number(filter.idKelas),
  }
}

export default function RiwayatAbsensi() {
  // Filter langsung berlaku saat diubah (tanpa tombol "Terapkan").
  const [diterapkan, setDiterapkan] = useState<FilterLayar>(filterAwal)
  const [page, setPage] = useState(1)
  const [hasil, setHasil] = useState<DaftarRiwayat | null>(null)
  const [error, setError] = useState('')
  const [sesiDetail, setSesiDetail] = useState<SesiRiwayat | null>(null)
  const [mengunduh, setMengunduh] = useState<FormatEkspor | null>(null)
  const [sedangMencetak, setSedangMencetak] = useState<string | null>(null)

  const muat = useCallback(async () => {
    setHasil(null)
    try {
      setHasil(await daftarRiwayat(keFilterApi(diterapkan), page, JUMLAH_PER_HALAMAN))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat riwayat absensi.'))
    }
  }, [diterapkan, page])

  useEffect(() => {
    void muat()
  }, [muat])

  function ubahFilter(baru: FilterLayar) {
    setDiterapkan(baru)
    setPage(1)
  }

  async function unduhSemua(format: FormatEkspor) {
    setMengunduh(format)
    try {
      await unduhRiwayat(keFilterApi(diterapkan), format)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh rekap.'))
    } finally {
      setMengunduh(null)
    }
  }

  async function cetakSesi(sesi: SesiRiwayat) {
    setSedangMencetak(kunciSesi(sesi))
    try {
      await unduhPresensiSesi(sesi.idJadwal, sesi.tanggal, 'pdf')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh PDF sesi.'))
    } finally {
      setSedangMencetak(null)
    }
  }

  return (
    <>
      <PageHeader
        judul="Riwayat Absensi"
        subjudul="Absensi yang sudah Anda simpan."
        aksi={
          <div className="flex gap-2.5">
            <TombolUnduh format="xlsx" label="Excel" mengunduh={mengunduh} onUnduh={(f) => void unduhSemua(f)} />
            <TombolUnduh format="pdf" label="Unduh PDF" mengunduh={mengunduh} onUnduh={(f) => void unduhSemua(f)} />
          </div>
        }
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <Kartu tanpaPadding className="overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <FilterRiwayat nilai={diterapkan} onUbah={ubahFilter} opsiKelas={hasil?.opsiKelas ?? []} />
        </div>

        {!error && <TabelRiwayat data={hasil?.data ?? null} sedangMencetak={sedangMencetak} onDetail={setSesiDetail} onCetak={(sesi) => void cetakSesi(sesi)} />}

        {hasil && hasil.total > 0 && (
          <Pagination
            page={page}
            limit={JUMLAH_PER_HALAMAN}
            total={hasil.total}
            satuan="sesi"
            onGantiHalaman={setPage}
            className="border-t border-border px-5 py-3"
          />
        )}
      </Kartu>

      <DialogDetailSesi sesi={sesiDetail} onTutup={() => setSesiDetail(null)} />
    </>
  )
}

type PropsUnduh = { format: FormatEkspor; label: string; mengunduh: FormatEkspor | null; onUnduh: (format: FormatEkspor) => void }

/** Unduh rekap riwayat sesuai filter (PDF/Excel). */
function TombolUnduh({ format, label, mengunduh, onUnduh }: PropsUnduh) {
  return (
    <Button variant="outline" className="h-10 rounded-[10px] bg-card" disabled={mengunduh !== null} onClick={() => onUnduh(format)}>
      {mengunduh === format ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
      {label}
    </Button>
  )
}
