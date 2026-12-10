import { useCallback, useEffect, useState } from 'react'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { PemilihAnak } from '@/components/layout/PemilihAnak'
import { Skeleton } from '@/components/ui/skeleton'
import { usePolling } from '@/hooks/usePolling'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { daftarIzinAnak, type DaftarIzinAnak, type PengajuanIzin as Pengajuan } from '@/services/izinService'
import { MenungguAnak } from './bersama/MenungguAnak'
import { DialogDetailPengajuan } from './pengajuan-izin/DialogDetailPengajuan'
import { FormPengajuan } from './pengajuan-izin/FormPengajuan'
import { RiwayatPengajuan } from './pengajuan-izin/RiwayatPengajuan'

// Status verifikasi dipantau berkala agar orang tua melihat keputusan wali kelas tanpa memuat ulang.
const INTERVAL_POLLING_MS = 60_000

export default function PengajuanIzin() {
  const { anak } = useAnakTerpilih()
  const idMurid = anak?.id ?? null
  const [data, setData] = useState<DaftarIzinAnak | null>(null)
  const [error, setError] = useState('')
  const [dipilih, setDipilih] = useState<Pengajuan | null>(null)

  useEffect(() => {
    setData(null)
  }, [idMurid])

  const muat = useCallback(async () => {
    if (idMurid === null) return
    try {
      setData(await daftarIzinAnak(idMurid))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat data pengajuan izin.'))
    }
  }, [idMurid])

  usePolling(muat, INTERVAL_POLLING_MS, idMurid !== null)

  if (!anak) return <MenungguAnak />

  return (
    <>
      <PageHeader judul="Pengajuan Izin" subjudul="Ajukan izin atau sakit. Wali kelas akan memverifikasi." aksi={<PemilihAnak />} />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {data ? <FormPengajuan anak={anak} regulasi={data.regulasi} onTerkirim={() => void muat()} /> : <Skeleton className="h-[32rem] rounded-xl" />}
        <RiwayatPengajuan daftar={data?.pengajuan ?? null} onPilih={setDipilih} />
      </div>

      <DialogDetailPengajuan pengajuan={dipilih} onTutup={() => setDipilih(null)} />
    </>
  )
}
