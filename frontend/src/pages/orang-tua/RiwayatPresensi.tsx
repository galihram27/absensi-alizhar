import { useCallback, useEffect, useState } from 'react'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Pagination } from '@/components/bersama/Pagination'
import { PemilihAnak } from '@/components/layout/PemilihAnak'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { awalBulanIni, tanggalHariIni } from '@/lib/tanggal'
import { ambilRiwayatSesi, type FilterStatusRiwayat, type RiwayatSesi } from '@/services/portalOrangTuaService'
import { MenungguAnak } from './bersama/MenungguAnak'
import { TabelRiwayatSesi } from './riwayat/TabelRiwayatSesi'

const JUMLAH_PER_HALAMAN = 10
const SEMUA = 'semua'

type NilaiStatus = FilterStatusRiwayat | typeof SEMUA

const PILIHAN_STATUS: { nilai: NilaiStatus; label: string }[] = [
  { nilai: SEMUA, label: 'Semua status' },
  { nilai: 'HADIR', label: 'Hadir' },
  { nilai: 'TERLAMBAT', label: 'Terlambat' },
  { nilai: 'IZIN', label: 'Izin' },
  { nilai: 'SAKIT', label: 'Sakit' },
  { nilai: 'ALFA', label: 'Alfa' },
]

export default function RiwayatPresensi() {
  const { anak } = useAnakTerpilih()
  const idMurid = anak?.id ?? null
  const [dari, setDari] = useState(awalBulanIni)
  const [sampai, setSampai] = useState(tanggalHariIni)
  const [status, setStatus] = useState<NilaiStatus>(SEMUA)
  const [page, setPage] = useState(1)
  const [hasil, setHasil] = useState<RiwayatSesi | null>(null)
  const [error, setError] = useState('')

  const muat = useCallback(async () => {
    if (idMurid === null) return
    setHasil(null)
    try {
      const filter = { dari, sampai, status: status === SEMUA ? undefined : status }
      setHasil(await ambilRiwayatSesi(idMurid, filter, page, JUMLAH_PER_HALAMAN))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat riwayat presensi.'))
    }
  }, [idMurid, dari, sampai, status, page])

  useEffect(() => {
    void muat()
  }, [muat])

  /** Setiap perubahan filter kembali ke halaman 1. Tanggal kosong (dihapus lewat keyboard) diabaikan. */
  function ubahFilter(ubah: () => void) {
    ubah()
    setPage(1)
  }

  if (!anak) return <MenungguAnak />

  return (
    <>
      {/* TODO(desain): tombol "Unduh PDF" di desain belum dibuat; belum ada ekspor riwayat untuk orang tua. */}
      <PageHeader judul="Riwayat Presensi" subjudul="Catatan per jam pelajaran dan keterlambatan di gerbang." aksi={<PemilihAnak />} />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <Kartu tanpaPadding className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border px-4 py-3 md:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
            <Input
              type="date"
              value={dari}
              max={sampai}
              onChange={(e) => e.target.value && ubahFilter(() => setDari(e.target.value))}
              aria-label="Dari tanggal"
              className="h-10 min-w-0 flex-1 rounded-[10px] bg-card sm:w-40 sm:flex-none"
            />
            <span className="text-muted-foreground">–</span>
            <Input
              type="date"
              value={sampai}
              min={dari}
              max={tanggalHariIni()}
              onChange={(e) => e.target.value && ubahFilter(() => setSampai(e.target.value))}
              aria-label="Sampai tanggal"
              className="h-10 min-w-0 flex-1 rounded-[10px] bg-card sm:w-40 sm:flex-none"
            />
          </div>
          <Select value={status} onValueChange={(v) => ubahFilter(() => setStatus(v as NilaiStatus))}>
            <SelectTrigger aria-label="Status" className="h-10! w-full rounded-[10px] bg-card sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PILIHAN_STATUS.map((p) => (
                <SelectItem key={p.nilai} value={p.nilai}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!error && <TabelRiwayatSesi data={hasil?.data ?? null} />}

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
    </>
  )
}
