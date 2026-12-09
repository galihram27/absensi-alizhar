import { useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/api'
import { tanggalHariIni } from '@/lib/tanggal'
import { ajukanIzin, type Regulasi } from '@/services/izinService'
import type { Anak } from '@/services/portalOrangTuaService'
import { AvatarMurid } from '../bersama/KartuMurid'
import { PilihanJenis } from './PilihanJenis'
import { UnggahLampiran } from './UnggahLampiran'
import { lampiranWajib, PANJANG_MAKS_ALASAN, periksaFile, periksaIsian, tanggalMulaiPalingAwal, type IsianIzin } from './validasi'

function isianKosong(): IsianIzin {
  const hariIni = tanggalHariIni()
  return { jenis: 'SAKIT', tanggalMulai: hariIni, tanggalSelesai: hariIni, alasan: '', lampiran: null }
}

// min-w-0: input tanggal punya lebar minimum bawaan browser yang bisa mendorong form keluar layar 390px.
const KELAS_INPUT = 'h-11 min-w-0 rounded-xl bg-muted/60 px-3 md:px-4'

type Props = { anak: Anak; regulasi: Regulasi; onTerkirim: () => void }

export function FormPengajuan({ anak, regulasi, onTerkirim }: Props) {
  const [isian, setIsian] = useState<IsianIzin>(isianKosong)
  const [mengirim, setMengirim] = useState(false)
  const wajibLampiran = lampiranWajib(isian, regulasi)

  function ubah<K extends keyof IsianIzin>(kunci: K, nilai: IsianIzin[K]) {
    setIsian((lama) => ({ ...lama, [kunci]: nilai }))
  }

  function pilihFile(file: File) {
    const kesalahan = periksaFile(file)
    if (kesalahan) {
      toast.error(kesalahan)
      return
    }
    ubah('lampiran', file)
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    const kesalahan = periksaIsian(isian, regulasi)
    if (kesalahan) {
      toast.error(kesalahan)
      return
    }
    setMengirim(true)
    try {
      await ajukanIzin({ idMurid: anak.id, ...isian, alasan: isian.alasan.trim() })
      toast.success('Permohonan izin terkirim dan menunggu verifikasi wali kelas.')
      setIsian(isianKosong())
      onTerkirim()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengirim permohonan izin.'))
    } finally {
      setMengirim(false)
    }
  }

  const keteranganLampiran = wajibLampiran
    ? `Wajib untuk sakit lebih dari ${regulasi.maksHariSakitTanpaLampiran} hari`
    : `Opsional • Wajib untuk sakit lebih dari ${regulasi.maksHariSakitTanpaLampiran} hari`

  return (
    <form onSubmit={kirim} className="space-y-6 rounded-xl bg-card p-4 shadow-sm md:p-6" noValidate>
      <div className="hidden items-center gap-3 rounded-xl border px-4 py-3 md:flex">
        <AvatarMurid nama={anak.nama} className="size-10 text-sm" />
        <p className="min-w-0 flex-1 truncate text-sm">
          <span className="font-semibold">{anak.nama}</span>
          <span className="text-muted-foreground"> • Kelas {anak.kelas} • NIS: {anak.nis}</span>
        </p>
        <StatusBadge aktif={anak.aktif} />
      </div>

      <PilihanJenis nilai={isian.jenis} onUbah={(jenis) => ubah('jenis', jenis)} />

      <div>
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          <div className="min-w-0 space-y-1.5">
            <label htmlFor="tanggal-mulai" className="text-sm font-semibold">Tanggal Mulai</label>
            <Input
              id="tanggal-mulai"
              type="date"
              className={KELAS_INPUT}
              min={tanggalMulaiPalingAwal(regulasi)}
              value={isian.tanggalMulai}
              onChange={(e) => ubah('tanggalMulai', e.target.value)}
              required
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <label htmlFor="tanggal-selesai" className="text-sm font-semibold">Tanggal Selesai</label>
            <Input
              id="tanggal-selesai"
              type="date"
              className={KELAS_INPUT}
              min={isian.tanggalMulai}
              value={isian.tanggalSelesai}
              onChange={(e) => ubah('tanggalSelesai', e.target.value)}
              required
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Izin sakit lebih dari <strong>{regulasi.maksHariSakitTanpaLampiran} hari</strong> wajib menyertakan surat dokter/keterangan
          pendukung; izin terencana dianjurkan diajukan H-1.
        </p>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="alasan-izin" className="text-sm font-semibold">Alasan &amp; Penjelasan Rinci</label>
          <span className="text-xs text-muted-foreground tabular-nums">
            {isian.alasan.length}/{PANJANG_MAKS_ALASAN}
          </span>
        </div>
        <textarea
          id="alasan-izin"
          rows={3}
          maxLength={PANJANG_MAKS_ALASAN}
          value={isian.alasan}
          onChange={(e) => ubah('alasan', e.target.value)}
          placeholder="Contoh: Ananda mengalami demam dan batuk sejak semalam, disarankan beristirahat di rumah."
          className="w-full resize-none rounded-xl border border-input bg-muted/60 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          required
        />
      </div>

      <UnggahLampiran
        file={isian.lampiran}
        onPilih={pilihFile}
        onHapus={() => ubah('lampiran', null)}
        keterangan={keteranganLampiran}
        wajib={wajibLampiran}
      />

      <div className="flex flex-col-reverse gap-3 md:flex-row md:justify-end">
        <Button type="button" variant="outline" className="h-11 rounded-xl px-5 font-semibold" onClick={() => setIsian(isianKosong())} disabled={mengirim}>
          Batal / Reset
        </Button>
        <Button type="submit" className="h-11 rounded-xl px-5 font-semibold" disabled={mengirim || !anak.aktif}>
          {mengirim ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          Kirim Permohonan Izin
        </Button>
      </div>
    </form>
  )
}
