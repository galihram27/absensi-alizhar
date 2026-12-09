import { CircleAlert } from 'lucide-react'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { useWaktuServer } from '@/hooks/useWaktuServer'
import { ambilAntreanHariIni } from '@/services/guruPiketService'
import { KotakError } from '@/components/bersama/KotakError'
import { useAntreanPiket } from './bersama/useAntreanPiket'
import { FormCatat } from './catat/FormCatat'
import { KartuAntrean } from './catat/KartuAntrean'

export default function CatatKeterlambatan() {
  const sekarang = useWaktuServer()
  const { antrean, error, muat, idSedangDiselesaikan, selesaikan } = useAntreanPiket(ambilAntreanHariIni)
  const batasMasuk = antrean?.batasMasuk ?? '07:00'

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold md:text-3xl">Catat Keterlambatan Siswa</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pencatatan siswa yang tiba lewat pukul {batasMasuk} WIB, lengkap dengan kelas, jam tiba, dan pembinaan membaca di perpustakaan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-status-alfa/30 bg-badge-bahaya px-3 py-2 text-sm font-medium text-badge-bahaya-foreground">
            <CircleAlert className="size-4" />
            Batas Masuk: {batasMasuk} WIB
          </span>
          <ChipTanggal />
        </div>
      </div>

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <FormCatat
          sekarang={sekarang}
          durasiMenit={antrean?.durasiPembinaanMenit ?? 20}
          alasanTidakBoleh={antrean ? antrean.pencatatan.alasan : null}
          onTersimpan={() => void muat()}
        />
        <KartuAntrean antrean={antrean} sekarang={sekarang} idSedangDiselesaikan={idSedangDiselesaikan} onSelesai={(item) => void selesaikan(item)} />
      </div>
    </>
  )
}
