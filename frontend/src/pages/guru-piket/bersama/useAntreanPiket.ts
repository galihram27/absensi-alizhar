import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { usePolling } from '@/hooks/usePolling'
import { getErrorMessage } from '@/lib/api'
import { selesaikanPembinaan, type AntreanHariIni, type ItemKeterlambatan } from '@/services/guruPiketService'

// Halaman "hari ini" dimuat ulang tiap 30 detik (PLAN.md Keputusan default #6); timer tetap berdetak tiap detik.
const INTERVAL_MUAT_ULANG_MS = 30_000

/** Antrean keterlambatan hari ini + aksi "Selesai", dipakai Dashboard dan Catat Keterlambatan. */
export function useAntreanPiket(ambil: () => Promise<AntreanHariIni>) {
  const [antrean, setAntrean] = useState<AntreanHariIni | null>(null)
  const [error, setError] = useState('')
  const [idSedangDiselesaikan, setIdSedangDiselesaikan] = useState<number | null>(null)

  const muat = useCallback(async () => {
    try {
      setAntrean(await ambil())
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data keterlambatan hari ini.'))
    }
  }, [ambil])
  usePolling(muat, INTERVAL_MUAT_ULANG_MS)

  async function selesaikan(item: ItemKeterlambatan) {
    setIdSedangDiselesaikan(item.id)
    try {
      await selesaikanPembinaan(item.id)
      toast.success(`Pembinaan ${item.nama} diselesaikan.`)
      await muat()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyelesaikan pembinaan.'))
    } finally {
      setIdSedangDiselesaikan(null)
    }
  }

  return { antrean, error, muat, idSedangDiselesaikan, selesaikan }
}
