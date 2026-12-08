import { useCallback, useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { DialogVerifikasiIzin } from '@/components/bersama/izin/DialogVerifikasiIzin'
import { keStatusApi, TabStatusIzin, type FilterStatus } from '@/components/bersama/izin/TabStatusIzin'
import { TabelPengajuanIzin } from '@/components/bersama/izin/TabelPengajuanIzin'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Pagination } from '@/components/bersama/Pagination'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getErrorMessage } from '@/lib/api'
import { daftarIzinAdmin, verifikasiIzinAdmin, type DaftarIzinAdmin, type PengajuanIzinAdmin } from '@/services/izinService'

const JUMLAH_PER_HALAMAN = 10
const JEDA_PENCARIAN_MS = 400
const SEMUA_KELAS = 'semua'

function alasanTidakBisa(p: PengajuanIzinAdmin | null): string | null {
  if (!p || p.bisaDiverifikasi) return null
  return `Pengajuan ini diverifikasi oleh wali kelas ${p.waliKelas ?? p.murid.kelas}. Admin hanya memverifikasi rombel tanpa wali kelas berakun aktif.`
}

// TODO(desain): halaman Pengajuan Izin admin belum ada di mockup; mengikuti gaya tabel Data Orang Tua.
export default function PengajuanIzinAdmin() {
  const [status, setStatus] = useState<FilterStatus>('MENUNGGU')
  const [pencarian, setPencarian] = useState('')
  const [pencarianAktif, setPencarianAktif] = useState('')
  const [idKelas, setIdKelas] = useState(SEMUA_KELAS)
  const [page, setPage] = useState(1)
  const [hasil, setHasil] = useState<DaftarIzinAdmin | null>(null)
  const [error, setError] = useState('')
  const [dipilih, setDipilih] = useState<PengajuanIzinAdmin | null>(null)

  // Tunda pencarian sebentar supaya tidak memanggil API di setiap ketikan.
  useEffect(() => {
    const id = window.setTimeout(() => setPencarianAktif(pencarian.trim()), JEDA_PENCARIAN_MS)
    return () => window.clearTimeout(id)
  }, [pencarian])

  // Ganti filter → kembali ke halaman 1.
  useEffect(() => {
    setPage(1)
  }, [pencarianAktif, idKelas, status])

  const muat = useCallback(async () => {
    try {
      const filter = {
        status: keStatusApi(status),
        search: pencarianAktif || undefined,
        idKelas: idKelas === SEMUA_KELAS ? undefined : Number(idKelas),
      }
      setHasil(await daftarIzinAdmin(filter, page, JUMLAH_PER_HALAMAN))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat pengajuan izin.'))
    }
  }, [status, pencarianAktif, idKelas, page])

  useEffect(() => {
    void muat()
  }, [muat])

  return (
    <>
      <PageHeader
        eyebrow="Panel Admin / Pengajuan Izin"
        judul="Pengajuan Izin & Sakit Siswa"
        subjudul="Pantau semua pengajuan dari orang tua. Verifikasi dilakukan wali kelas; admin memverifikasi bila rombel tidak memiliki wali kelas berakun."
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <section className="mb-6 flex flex-wrap gap-3 rounded-xl bg-card p-4 shadow-sm">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={pencarian}
            onChange={(e) => setPencarian(e.target.value)}
            placeholder="Cari nama atau NIS siswa..."
            aria-label="Cari nama atau NIS siswa"
            className="h-11 rounded-xl border-0 bg-muted pl-11"
          />
        </div>
        <Select value={idKelas} onValueChange={setIdKelas}>
          <SelectTrigger aria-label="Filter kelas" className="h-11 w-44 rounded-xl border-0 bg-muted px-4 font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SEMUA_KELAS}>Semua Kelas</SelectItem>
            {hasil?.opsiKelas.map((k) => (
              <SelectItem key={k.id} value={String(k.id)}>
                Kelas {k.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <Kartu>
        <div className="mb-4">
          <TabStatusIzin nilai={status} perStatus={hasil?.perStatus ?? null} onUbah={setStatus} />
        </div>
        <TabelPengajuanIzin
          data={hasil?.data ?? null}
          offset={(page - 1) * JUMLAH_PER_HALAMAN}
          onTinjau={setDipilih}
          labelAksi={(p) => (p.status === 'MENUNGGU' && p.bisaDiverifikasi ? 'Verifikasi' : 'Detail')}
          perluTindakan={(p) => p.status === 'MENUNGGU' && p.bisaDiverifikasi}
          tampilkanWali
        />
        {hasil && hasil.total > 0 && (
          <Pagination page={page} limit={JUMLAH_PER_HALAMAN} total={hasil.total} satuan="pengajuan" onGantiHalaman={setPage} />
        )}
      </Kartu>

      <DialogVerifikasiIzin
        pengajuan={dipilih}
        alasanTidakBisa={alasanTidakBisa(dipilih)}
        onVerifikasi={verifikasiIzinAdmin}
        onTutup={() => setDipilih(null)}
        onBerubah={() => void muat()}
      />
    </>
  )
}
