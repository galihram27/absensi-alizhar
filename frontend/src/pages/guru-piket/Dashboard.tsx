import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { useWaktuServer } from '@/hooks/useWaktuServer'
import { ambilDashboard } from '@/services/guruPiketService'
import { KotakError } from '@/components/bersama/KotakError'
import { statusDiLayar } from './bersama/pembinaan'
import { useAntreanPiket } from './bersama/useAntreanPiket'
import { KartuKeterlambatanTerbaru } from './dashboard/KartuKeterlambatanTerbaru'
import { KartuPembinaanPerpus } from './dashboard/KartuPembinaanPerpus'
import { KpiPiket } from './dashboard/KpiPiket'

export default function DashboardPiket() {
  const sekarang = useWaktuServer()
  const { antrean, error, muat, idSedangDiselesaikan, selesaikan } = useAntreanPiket(ambilDashboard)

  const batasMasuk = antrean?.batasMasuk ?? '07:00'
  const durasiMenit = antrean?.durasiPembinaanMenit ?? 20
  const sedangPembinaan = antrean ? antrean.daftar.filter((d) => statusDiLayar(d, sekarang) === 'SEDANG').length : null

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold md:text-3xl">Dashboard Guru Piket</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pemantauan kedisiplinan gerbang, rekap keterlambatan harian, dan pembinaan siswa</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ChipTanggal />
          <Link
            to="/piket/catat"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="size-4" />
            Catat Siswa Terlambat
          </Link>
        </div>
      </div>

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}
      {antrean && !antrean.pencatatan.boleh && (
        // TODO(desain): pemberitahuan di luar hari piket tidak ada di mockup.
        <p className="mb-6 rounded-xl bg-badge-peringatan p-3 text-sm text-badge-peringatan-foreground">{antrean.pencatatan.alasan}</p>
      )}

      <KpiPiket terlambatHariIni={antrean?.daftar.length ?? null} sedangPembinaan={sedangPembinaan} batasMasuk={batasMasuk} durasiMenit={durasiMenit} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <KartuKeterlambatanTerbaru daftar={antrean?.daftar ?? null} sekarang={sekarang} batasMasuk={batasMasuk} />
        <KartuPembinaanPerpus
          daftar={antrean?.daftar ?? null}
          sekarang={sekarang}
          durasiMenit={durasiMenit}
          bolehMenyelesaikan={antrean?.pencatatan.boleh ?? false}
          idSedangDiselesaikan={idSedangDiselesaikan}
          onSelesai={(item) => void selesaikan(item)}
        />
      </div>
    </>
  )
}
