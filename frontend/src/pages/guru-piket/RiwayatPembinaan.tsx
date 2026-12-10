import { useCallback, useEffect, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { useWaktuServer } from '@/hooks/useWaktuServer'
import { getErrorMessage } from '@/lib/api'
import { daftarBulanTerakhir } from '@/lib/tanggal'
import { daftarRiwayat, unduhRiwayat, type FilterRiwayatPiket as FilterApi, type ItemKeterlambatan, type RiwayatPiket } from '@/services/guruPiketService'
import { DialogDetailKeterlambatan } from './riwayat/DialogDetailKeterlambatan'
import { FilterRiwayatPiket, SEMUA, type NilaiStatus } from './riwayat/FilterRiwayatPiket'
import { TabelRiwayatPiket } from './riwayat/TabelRiwayatPiket'

const JUMLAH_PER_HALAMAN = 10
const JUMLAH_BULAN_PILIHAN = 12
const JEDA_KETIK_MS = 300

type FormatUnduh = 'pdf' | 'xlsx'

function keFilterApi(bulan: string, idKelas: string, status: NilaiStatus, cari: string): FilterApi {
  return {
    bulan,
    idKelas: idKelas === SEMUA ? undefined : Number(idKelas),
    status: status === SEMUA ? undefined : status,
    search: cari || undefined,
  }
}

export default function RiwayatPembinaan() {
  const sekarang = useWaktuServer()
  const pilihanBulan = daftarBulanTerakhir(JUMLAH_BULAN_PILIHAN)
  const [bulan, setBulan] = useState(pilihanBulan[0]!)
  const [idKelas, setIdKelas] = useState(SEMUA)
  const [status, setStatus] = useState<NilaiStatus>(SEMUA)
  const [cari, setCari] = useState('')
  const [cariDiterapkan, setCariDiterapkan] = useState('')
  const [page, setPage] = useState(1)
  const [hasil, setHasil] = useState<RiwayatPiket | null>(null)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<ItemKeterlambatan | null>(null)
  const [mengunduh, setMengunduh] = useState<FormatUnduh | null>(null)

  // Pencarian diterapkan setelah guru berhenti mengetik sebentar.
  useEffect(() => {
    const id = window.setTimeout(() => {
      setCariDiterapkan(cari.trim())
      setPage(1)
    }, JEDA_KETIK_MS)
    return () => window.clearTimeout(id)
  }, [cari])

  const muat = useCallback(async () => {
    try {
      setHasil(await daftarRiwayat(keFilterApi(bulan, idKelas, status, cariDiterapkan), page, JUMLAH_PER_HALAMAN))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat riwayat keterlambatan.'))
    }
  }, [bulan, idKelas, status, cariDiterapkan, page])

  useEffect(() => {
    setHasil(null)
    void muat()
  }, [muat])

  /** Setiap perubahan filter kembali ke halaman 1. */
  function ubahFilter(ubah: () => void) {
    ubah()
    setPage(1)
  }

  async function unduh(format: FormatUnduh) {
    setMengunduh(format)
    try {
      await unduhRiwayat(keFilterApi(bulan, idKelas, status, cariDiterapkan), format)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh riwayat.'))
    } finally {
      setMengunduh(null)
    }
  }

  return (
    <>
      <PageHeader
        judul="Riwayat & Pembinaan"
        subjudul="Catatan keterlambatan dan status pembinaan siswa."
        // TODO(desain): tombol unduh tidak ada di desain; dipertahankan karena fitur ekspor sudah ada.
        aksi={
          <div className="flex gap-2.5">
            <TombolUnduh format="xlsx" label="Excel" mengunduh={mengunduh} onUnduh={(f) => void unduh(f)} />
            <TombolUnduh format="pdf" label="PDF" mengunduh={mengunduh} onUnduh={(f) => void unduh(f)} />
          </div>
        }
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <Kartu tanpaPadding className="overflow-hidden">
        <div className="border-b border-border px-5 py-3">
          <FilterRiwayatPiket
            pilihanBulan={pilihanBulan}
            bulan={bulan}
            onUbahBulan={(v) => ubahFilter(() => setBulan(v))}
            opsiKelas={hasil?.opsiKelas ?? []}
            idKelas={idKelas}
            onUbahKelas={(v) => ubahFilter(() => setIdKelas(v))}
            status={status}
            onUbahStatus={(v) => ubahFilter(() => setStatus(v))}
            ambang={hasil?.ambang ?? null}
            cari={cari}
            onUbahCari={setCari}
          />
        </div>

        <TabelRiwayatPiket data={hasil?.data ?? null} sekarang={sekarang} onDetail={setDetail} />

        {hasil && hasil.total > 0 && (
          <Pagination
            page={page}
            limit={JUMLAH_PER_HALAMAN}
            total={hasil.total}
            satuan="catatan"
            onGantiHalaman={setPage}
            className="border-t border-border px-5 py-3"
          />
        )}
      </Kartu>

      <DialogDetailKeterlambatan item={detail} onTutup={() => setDetail(null)} />
    </>
  )
}

type PropsUnduh = { format: FormatUnduh; label: string; mengunduh: FormatUnduh | null; onUnduh: (format: FormatUnduh) => void }

function TombolUnduh({ format, label, mengunduh, onUnduh }: PropsUnduh) {
  return (
    <Button variant="outline" className="h-10 rounded-[10px] bg-card" disabled={mengunduh !== null} onClick={() => onUnduh(format)}>
      {mengunduh === format ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
      {label}
    </Button>
  )
}
