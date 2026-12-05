import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Download, FileSpreadsheet, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { awalBulanIni, tanggalHariIni } from '@/lib/tanggal'
import {
  daftarRiwayat,
  unduhPresensiSesi,
  unduhRiwayat,
  type DaftarRiwayat,
  type FilterRiwayat,
  type FormatEkspor,
  type SesiRiwayat,
} from '@/services/guruAmpuService'
import { DialogDetailSesi } from './riwayat/DialogDetailSesi'
import { KartuFilterRiwayat, SEMUA_KELAS, type FilterLayar } from './riwayat/KartuFilterRiwayat'
import { kunciSesi, TabelRiwayat } from './riwayat/TabelRiwayat'

const JUMLAH_PER_HALAMAN = 10

function filterAwal(): FilterLayar {
  return { dari: awalBulanIni(), sampai: tanggalHariIni(), idKelas: SEMUA_KELAS }
}

function keFilterApi(filter: FilterLayar): FilterRiwayat {
  return {
    dari: filter.dari,
    sampai: filter.sampai,
    idKelas: filter.idKelas === SEMUA_KELAS ? undefined : Number(filter.idKelas),
  }
}

export default function RiwayatAbsensi() {
  const { user } = useAuth()
  const tahunAjaran = useTahunAjaran()
  // Draf = isian kartu filter; diterapkan = yang dipakai untuk tabel & ekspor (setelah "Terapkan Filter").
  const [draf, setDraf] = useState<FilterLayar>(filterAwal)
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

  function terapkan() {
    setDiterapkan(draf)
    setPage(1)
  }

  function reset() {
    setDraf(filterAwal())
    setDiterapkan(filterAwal())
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-1.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            Portal Guru Ampu <ChevronRight className="size-3" /> Presensi Pembelajaran <ChevronRight className="size-3" />
            <span className="font-semibold text-primary">Arsip Riwayat</span>
          </nav>
          <h1 className="text-2xl font-semibold md:text-3xl">Riwayat Absensi Pelajaran</h1>
          <p className="mt-1 text-sm text-muted-foreground md:text-base">
            Arsip dan rekapitulasi kehadiran mata pelajaran yang telah diselenggarakan • {user?.nama}
          </p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <ChipTanggal />
          <div className="flex gap-2">
            <Button variant="outline" className="h-11 bg-card" disabled={mengunduh !== null} onClick={() => void unduhSemua('xlsx')}>
              {mengunduh === 'xlsx' ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4" />}
              Ekspor Rekap Excel
            </Button>
            <Button className="h-11" disabled={mengunduh !== null} onClick={() => void unduhSemua('pdf')}>
              {mengunduh === 'pdf' ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              Unduh PDF
            </Button>
          </div>
        </div>
      </div>

      <KartuFilterRiwayat
        draf={draf}
        onUbahDraf={setDraf}
        opsiKelas={hasil?.opsiKelas ?? []}
        keteranganPeriode={tahunAjaran?.label}
        onReset={reset}
        onTerapkan={terapkan}
      />

      <section className="rounded-xl bg-card p-5 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <span className="size-2.5 rounded-full bg-primary" aria-hidden="true" />
          Riwayat Absensi Kelas
        </h2>

        {error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
            {error}
            <Button variant="outline" size="sm" onClick={() => void muat()}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <TabelRiwayat
            data={hasil?.data ?? null}
            offset={(page - 1) * JUMLAH_PER_HALAMAN}
            sedangMencetak={sedangMencetak}
            onDetail={setSesiDetail}
            onCetak={(sesi) => void cetakSesi(sesi)}
          />
        )}

        {hasil && hasil.total > 0 && (
          <div className="mt-4 border-t pt-4">
            <Pagination page={page} limit={JUMLAH_PER_HALAMAN} total={hasil.total} satuan="riwayat sesi" onGantiHalaman={setPage} />
          </div>
        )}
      </section>

      <DialogDetailSesi sesi={sesiDetail} onTutup={() => setSesiDetail(null)} />
    </>
  )
}
