import { useCallback, useEffect, useState } from 'react'
import { FileSpreadsheet, FileText, Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Pagination } from '@/components/bersama/Pagination'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useWaktuServer } from '@/hooks/useWaktuServer'
import { getErrorMessage } from '@/lib/api'
import { tanggalHariIni } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import {
  daftarRiwayat,
  unduhRiwayat,
  type FilterRiwayatPiket,
  type ItemKeterlambatan,
  type RiwayatPiket,
  type StatusFilterRiwayat,
} from '@/services/guruPiketService'
import { KotakError } from './bersama/KotakError'
import { DialogDetailKeterlambatan } from './riwayat/DialogDetailKeterlambatan'
import { KpiRiwayat } from './riwayat/KpiRiwayat'
import { TabelRiwayatPiket } from './riwayat/TabelRiwayatPiket'

const JUMLAH_PER_HALAMAN = 10
const JUMLAH_BULAN_PILIHAN = 12
const JEDA_KETIK_MS = 300
const SEMUA = 'semua'

/** "2026-11" → "November 2026" / "Nov 2026" */
function namaBulan(bulan: string, gaya: 'long' | 'short'): string {
  return new Intl.DateTimeFormat('id-ID', { month: gaya, year: 'numeric', timeZone: 'UTC' }).format(new Date(`${bulan}-01T00:00:00Z`))
}

/** Bulan berjalan dan 11 bulan sebelumnya, terbaru dulu. */
function daftarBulan(): string[] {
  const [tahun, bulan] = tanggalHariIni().split('-').map(Number)
  return Array.from({ length: JUMLAH_BULAN_PILIHAN }, (_, i) => {
    const d = new Date(Date.UTC(tahun!, bulan! - 1 - i, 1))
    return d.toISOString().slice(0, 7)
  })
}

function keFilterApi(bulan: string, idKelas: string, status: StatusFilterRiwayat | typeof SEMUA, cari: string): FilterRiwayatPiket {
  return {
    bulan,
    idKelas: idKelas === SEMUA ? undefined : Number(idKelas),
    status: status === SEMUA ? undefined : status,
    search: cari || undefined,
  }
}

export default function RiwayatPembinaan() {
  const sekarang = useWaktuServer()
  const pilihanBulan = daftarBulan()
  const [bulan, setBulan] = useState(pilihanBulan[0]!)
  const [idKelas, setIdKelas] = useState(SEMUA)
  const [status, setStatus] = useState<StatusFilterRiwayat | typeof SEMUA>(SEMUA)
  const [cari, setCari] = useState('')
  const [cariDiterapkan, setCariDiterapkan] = useState('')
  const [page, setPage] = useState(1)
  const [hasil, setHasil] = useState<RiwayatPiket | null>(null)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<ItemKeterlambatan | null>(null)
  const [mengunduh, setMengunduh] = useState<'pdf' | 'xlsx' | null>(null)

  // Pencarian diterapkan setelah guru berhenti mengetik sebentar.
  useEffect(() => {
    const id = window.setTimeout(() => {
      setCariDiterapkan(cari.trim())
      setPage(1)
    }, JEDA_KETIK_MS)
    return () => window.clearTimeout(id)
  }, [cari])

  const filter: FilterRiwayatPiket = keFilterApi(bulan, idKelas, status, cariDiterapkan)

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

  function ubahFilter(ubah: () => void) {
    ubah()
    setPage(1)
  }

  async function unduh(format: 'pdf' | 'xlsx') {
    setMengunduh(format)
    try {
      await unduhRiwayat(filter, format)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh riwayat.'))
    } finally {
      setMengunduh(null)
    }
  }

  const tab: { nilai: StatusFilterRiwayat | typeof SEMUA; label: string }[] = [
    { nilai: SEMUA, label: 'Semua Status' },
    { nilai: 'SEDANG', label: 'Sedang Pembinaan' },
    { nilai: 'SELESAI', label: 'Pembinaan Selesai' },
    { nilai: 'ARAHAN_BK', label: hasil ? `Arahan BK (≥${hasil.ambang.arahanBk}×)` : 'Arahan BK' },
    { nilai: 'PANGGILAN_ORTU', label: hasil ? `Panggilan Ortu (≥${hasil.ambang.panggilanOrtu}×)` : 'Panggilan Ortu' },
  ]

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold md:text-3xl">Riwayat &amp; Pembinaan Siswa</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rekap histori keterlambatan, pemantauan timer pembinaan perpustakaan, dan tindak lanjut BK.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={bulan} onValueChange={(v) => ubahFilter(() => setBulan(v))}>
            <SelectTrigger aria-label="Pilih bulan" className="h-10 min-w-48 rounded-lg bg-card data-[size=default]:h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6} className="max-h-80 rounded-xl">
              {pilihanBulan.map((b, i) => (
                <SelectItem key={b} value={b}>
                  {i === 0 ? `Bulan Ini (${namaBulan(b, 'short')})` : namaBulan(b, 'long')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" className="h-10 bg-card" disabled={mengunduh !== null} onClick={() => void unduh('xlsx')}>
            {mengunduh === 'xlsx' ? <Loader2 className="size-4 animate-spin" /> : <FileSpreadsheet className="size-4" />}
            Ekspor Spreadsheet
          </Button>
          <Button className="h-10" disabled={mengunduh !== null} onClick={() => void unduh('pdf')}>
            {mengunduh === 'pdf' ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            Ekspor PDF
          </Button>
        </div>
      </div>

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <KpiRiwayat data={hasil} namaBulanPendek={namaBulan(bulan, 'short')} />

      <section className="rounded-xl bg-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-56 flex-1 md:max-w-sm">
            <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Cari nama siswa atau NIS…"
              aria-label="Cari nama siswa atau NIS"
              className="h-10 w-full rounded-lg border bg-card pr-4 pl-10 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <Select value={idKelas} onValueChange={(v) => ubahFilter(() => setIdKelas(v))}>
            <SelectTrigger aria-label="Filter kelas" className="h-10 min-w-36 rounded-lg data-[size=default]:h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6} className="max-h-80 rounded-xl">
              <SelectItem value={SEMUA}>Semua Kelas</SelectItem>
              {hasil?.opsiKelas.map((k) => (
                <SelectItem key={k.id} value={String(k.id)}>
                  Kelas {k.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div role="tablist" aria-label="Filter status" className="mb-4 flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {tab.map((t) => (
            <button
              key={t.nilai}
              type="button"
              role="tab"
              aria-selected={status === t.nilai}
              onClick={() => ubahFilter(() => setStatus(t.nilai))}
              className={cn(
                'min-h-9 rounded-md px-3 text-sm font-medium transition-colors',
                status === t.nilai ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <TabelRiwayatPiket data={hasil?.data ?? null} sekarang={sekarang} durasiMenit={hasil?.durasiPembinaanMenit ?? 20} onDetail={setDetail} />

        {hasil && hasil.total > 0 && (
          <div className="mt-4 border-t pt-4">
            <Pagination page={page} limit={JUMLAH_PER_HALAMAN} total={hasil.total} satuan="riwayat pembinaan siswa" onGantiHalaman={setPage} />
          </div>
        )}
      </section>

      <DialogDetailKeterlambatan item={detail} onTutup={() => setDetail(null)} />
    </>
  )
}
