import { Link } from 'react-router'
import { BookOpen, Clock, Plus, TriangleAlert } from 'lucide-react'
import { KartuStatistik } from '@/components/bersama/KartuStatistik'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Button } from '@/components/ui/button'
import { useWaktuServer } from '@/hooks/useWaktuServer'
import { formatTanggalPanjang } from '@/lib/format'
import { ambilDashboard, type ItemKeterlambatan } from '@/services/guruPiketService'
import { statusDiLayar } from './bersama/pembinaan'
import { useAntreanPiket } from './bersama/useAntreanPiket'
import { TabelHariIni } from './dashboard/TabelHariIni'

/** "1 arahan BK · 1 panggilan orang tua" */
function rincianTindakLanjut(daftar: ItemKeterlambatan[]): string {
  const arahanBk = daftar.filter((d) => d.tindakLanjut === 'ARAHAN_BK').length
  const panggilanOrtu = daftar.filter((d) => d.tindakLanjut === 'PANGGILAN_ORTU').length
  return `${arahanBk} arahan BK · ${panggilanOrtu} panggilan orang tua`
}

export default function DashboardPiket() {
  const sekarang = useWaktuServer()
  const { antrean, error, muat, idSedangDiselesaikan, selesaikan } = useAntreanPiket(ambilDashboard)

  const batasMasuk = antrean?.batasMasuk ?? '07:00'
  const durasiMenit = antrean?.durasiPembinaanMenit ?? 20
  const daftar = antrean?.daftar ?? null
  const sedangPembinaan = daftar ? daftar.filter((d) => statusDiLayar(d, sekarang) === 'SEDANG').length : null
  const perluTindakLanjut = daftar ? daftar.filter((d) => d.tindakLanjut !== null).length : null

  return (
    <>
      <PageHeader
        judul="Piket Hari Ini"
        subjudul={`${formatTanggalPanjang(sekarang)} · batas masuk ${batasMasuk}`}
        aksi={
          <Button asChild className="h-10 rounded-[10px]">
            <Link to="/piket/catat">
              <Plus className="size-4" />
              Catat terlambat
            </Link>
          </Button>
        }
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}
      {antrean && !antrean.pencatatan.boleh && (
        // TODO(desain): pemberitahuan di luar hari piket tidak ada di desain.
        <p className="mb-5 rounded-xl bg-badge-peringatan p-3 text-sm text-badge-peringatan-foreground">{antrean.pencatatan.alasan}</p>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <KartuStatistik label="Terlambat hari ini" nilai={daftar ? String(daftar.length) : null} ikon={Clock} warna="oranye" />
        <KartuStatistik
          label="Sedang pembinaan"
          nilai={sedangPembinaan === null ? null : String(sedangPembinaan)}
          keterangan={`selesai otomatis setelah ${durasiMenit} menit`}
          ikon={BookOpen}
          warna="kuning"
        />
        {/* TODO(desain): desain menghitung "bulan ini", tetapi data dashboard hanya berisi keterlambatan hari ini. */}
        <KartuStatistik
          label="Perlu tindak lanjut hari ini"
          nilai={perluTindakLanjut === null ? null : String(perluTindakLanjut)}
          keterangan={daftar ? rincianTindakLanjut(daftar) : undefined}
          ikon={TriangleAlert}
          warna="oranye"
        />
      </div>

      <TabelHariIni
        daftar={daftar}
        sekarang={sekarang}
        bolehMenyelesaikan={antrean?.pencatatan.boleh ?? false}
        idSedangDiselesaikan={idSedangDiselesaikan}
        onSelesai={(item) => void selesaikan(item)}
      />
    </>
  )
}
