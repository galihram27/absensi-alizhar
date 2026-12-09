import { useCallback, useEffect, useState } from 'react'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { KotakError } from '@/components/bersama/KotakError'
import { PageHeader } from '@/components/bersama/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { usePolling } from '@/hooks/usePolling'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { getErrorMessage } from '@/lib/api'
import { daftarIzinAnak, type DaftarIzinAnak, type PengajuanIzin as Pengajuan } from '@/services/izinService'
import { KartuMurid } from './bersama/KartuMurid'
import { MenungguAnak } from './bersama/MenungguAnak'
import { DialogDetailPengajuan } from './pengajuan-izin/DialogDetailPengajuan'
import { FormPengajuan } from './pengajuan-izin/FormPengajuan'
import { KartuRegulasi } from './pengajuan-izin/KartuRegulasi'
import { StatusPermohonan } from './pengajuan-izin/StatusPermohonan'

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
      <PageHeader
        eyebrow="Portal Orang Tua / Pengajuan Izin Online"
        judul="Pengajuan Izin & Sakit Siswa"
        subjudul="Kirim surat permohonan izin atau keterangan dokter ke Wali Kelas & Guru Piket"
        aksi={<ChipTanggal />}
      />

      {error && <KotakError pesan={error} onCobaLagi={() => void muat()} />}

      <KartuMurid murid={anak} className="mb-4 md:hidden" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        {data ? <FormPengajuan anak={anak} regulasi={data.regulasi} onTerkirim={() => void muat()} /> : <Skeleton className="h-[36rem] rounded-xl" />}
        <div className="space-y-6">
          <StatusPermohonan daftar={data?.pengajuan ?? null} onPilih={setDipilih} />
          {data && <KartuRegulasi regulasi={data.regulasi} />}
        </div>
      </div>

      <DialogDetailPengajuan pengajuan={dipilih} onTutup={() => setDipilih(null)} />
    </>
  )
}
