import { useCallback, useEffect, useState } from 'react'
import { DialogVerifikasiIzin } from '@/components/bersama/izin/DialogVerifikasiIzin'
import { keStatusApi, TabStatusIzin, type FilterStatus } from '@/components/bersama/izin/TabStatusIzin'
import { TabelPengajuanIzin } from '@/components/bersama/izin/TabelPengajuanIzin'
import { Kartu } from '@/components/bersama/Kartu'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Pagination } from '@/components/bersama/Pagination'
import { getErrorMessage } from '@/lib/api'
import { daftarIzinWali, verifikasiIzinWali, type DaftarIzinWali, type PengajuanIzin } from '@/services/izinService'

const JUMLAH_PER_HALAMAN = 10

// TODO(desain): desain baru menampilkan tinjauan di panel kanan; sementara tetap memakai dialog agar sama di HP & desktop.
export default function VerifikasiIzin() {
  const [status, setStatus] = useState<FilterStatus>('MENUNGGU')
  const [page, setPage] = useState(1)
  const [hasil, setHasil] = useState<DaftarIzinWali | null>(null)
  const [error, setError] = useState('')
  const [dipilih, setDipilih] = useState<PengajuanIzin | null>(null)

  const muat = useCallback(async () => {
    try {
      setHasil(await daftarIzinWali(keStatusApi(status), page, JUMLAH_PER_HALAMAN))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat pengajuan izin.'))
    }
  }, [status, page])

  useEffect(() => {
    void muat()
  }, [muat])

  function gantiStatus(baru: FilterStatus) {
    setStatus(baru)
    setPage(1)
    setHasil(null)
  }

  const kelas = hasil?.kelas.join(', ')

  return (
    <>
      <PageHeader
        judul="Verifikasi Izin"
        subjudul={kelas ? `Pengajuan dari orang tua siswa kelas perwalian Anda (${kelas}).` : 'Pengajuan dari orang tua siswa kelas perwalian Anda.'}
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <Kartu tanpaPadding className="overflow-hidden">
        <TabStatusIzin nilai={status} perStatus={hasil?.perStatus ?? null} onUbah={gantiStatus} />
        <TabelPengajuanIzin
          data={hasil?.data ?? null}
          onTinjau={setDipilih}
          labelAksi={(p) => (p.status === 'MENUNGGU' ? 'Tinjau' : 'Detail')}
          tampilkanStatus={status === 'SEMUA'}
        />
        {hasil && hasil.total > 0 && (
          <Pagination
            page={page}
            limit={JUMLAH_PER_HALAMAN}
            total={hasil.total}
            satuan="pengajuan"
            onGantiHalaman={setPage}
            className="border-t border-border px-5 py-3"
          />
        )}
      </Kartu>

      <DialogVerifikasiIzin
        pengajuan={dipilih}
        alasanTidakBisa={null}
        onVerifikasi={verifikasiIzinWali}
        onTutup={() => setDipilih(null)}
        onBerubah={() => void muat()}
      />
    </>
  )
}
