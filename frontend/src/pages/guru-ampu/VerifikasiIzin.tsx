import { useCallback, useEffect, useState } from 'react'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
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

// TODO(desain): halaman Verifikasi Izin (wali kelas) belum ada di mockup; mengikuti gaya Riwayat Absensi Guru Ampu.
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
        eyebrow="Portal Akademik / Verifikasi Izin"
        judul="Verifikasi Izin Siswa"
        subjudul={kelas ? `Pengajuan izin & sakit dari orang tua siswa kelas perwalian Anda (${kelas}).` : 'Pengajuan izin & sakit dari orang tua siswa kelas perwalian Anda.'}
        aksi={<ChipTanggal />}
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <Kartu>
        <div className="mb-4">
          <TabStatusIzin nilai={status} perStatus={hasil?.perStatus ?? null} onUbah={gantiStatus} />
        </div>
        <TabelPengajuanIzin
          data={hasil?.data ?? null}
          offset={(page - 1) * JUMLAH_PER_HALAMAN}
          onTinjau={setDipilih}
          labelAksi={(p) => (p.status === 'MENUNGGU' ? 'Tinjau' : 'Detail')}
        />
        {hasil && hasil.total > 0 && (
          <Pagination page={page} limit={JUMLAH_PER_HALAMAN} total={hasil.total} satuan="pengajuan" onGantiHalaman={setPage} />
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
