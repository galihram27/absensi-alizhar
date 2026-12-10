import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { useWaktuServer } from '@/hooks/useWaktuServer'
import { formatTanggalPanjang } from '@/lib/format'
import { ambilAntreanHariIni } from '@/services/guruPiketService'
import { useAntreanPiket } from './bersama/useAntreanPiket'
import { FormCatat } from './catat/FormCatat'
import { KartuSedangPembinaan } from './catat/KartuSedangPembinaan'

export default function CatatKeterlambatan() {
  const sekarang = useWaktuServer()
  const { antrean, error, muat, idSedangDiselesaikan, selesaikan } = useAntreanPiket(ambilAntreanHariIni)

  return (
    <>
      <PageHeader judul="Catat Keterlambatan" subjudul={formatTanggalPanjang(sekarang)} />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <FormCatat
          sekarang={sekarang}
          batasMasuk={antrean?.batasMasuk ?? '07:00'}
          durasiMenit={antrean?.durasiPembinaanMenit ?? 20}
          alasanTidakBoleh={antrean ? antrean.pencatatan.alasan : null}
          onTersimpan={() => void muat()}
        />
        {/* TODO(desain): di HP desain tidak menampilkan tombol "Selesaikan"; pembinaan tetap bisa diselesaikan dari layar lebar. */}
        <KartuSedangPembinaan
          daftar={antrean?.daftar ?? null}
          sekarang={sekarang}
          bolehMenyelesaikan={antrean?.pencatatan.boleh ?? false}
          idSedangDiselesaikan={idSedangDiselesaikan}
          onSelesai={(item) => void selesaikan(item)}
        />
      </div>
    </>
  )
}
