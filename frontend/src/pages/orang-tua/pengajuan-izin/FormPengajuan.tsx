import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/api'
import { tanggalHariIni } from '@/lib/tanggal'
import { ajukanIzin, type Regulasi } from '@/services/izinService'
import type { Anak } from '@/services/portalOrangTuaService'
import { PilihanJenis } from './PilihanJenis'
import { UnggahLampiran } from './UnggahLampiran'
import { lampiranWajib, PANJANG_MAKS_ALASAN, periksaFile, periksaIsian, tanggalMulaiPalingAwal, type IsianIzin } from './validasi'

function isianKosong(): IsianIzin {
  const hariIni = tanggalHariIni()
  return { jenis: 'SAKIT', tanggalMulai: hariIni, tanggalSelesai: hariIni, alasan: '', lampiran: null }
}

// min-w-0: input tanggal punya lebar minimum bawaan browser yang bisa mendorong form keluar layar 390px.
const KELAS_INPUT = 'h-11 min-w-0 rounded-[10px] bg-card px-3'

type Props = { anak: Anak; regulasi: Regulasi; onTerkirim: () => void }

/** Kartu "Ajukan baru": jenis, tanggal, alasan, lampiran, lalu kirim ke wali kelas. */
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
      toast.success('Pengajuan terkirim dan menunggu verifikasi wali kelas.')
      setIsian(isianKosong())
      onTerkirim()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengirim pengajuan izin.'))
    } finally {
      setMengirim(false)
    }
  }

  const keteranganLampiran = wajibLampiran
    ? `(wajib untuk sakit lebih dari ${regulasi.maksHariSakitTanpaLampiran} hari, JPG/PNG/PDF maks. 5 MB)`
    : '(opsional, JPG/PNG/PDF maks. 5 MB)'

  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul="Ajukan baru" />
      <form onSubmit={kirim} className="space-y-4 p-5" noValidate>
        <PilihanJenis nilai={isian.jenis} onUbah={(jenis) => ubah('jenis', jenis)} />

        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1.5">
            <label htmlFor="tanggal-mulai" className="text-sm font-medium">
              Dari<span className="hidden sm:inline"> tanggal</span>
            </label>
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
            <label htmlFor="tanggal-selesai" className="text-sm font-medium">
              Sampai<span className="hidden sm:inline"> tanggal</span>
            </label>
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

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="alasan-izin" className="text-sm font-medium">
              Alasan
            </label>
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
            placeholder="mis. Demam dan batuk sejak semalam."
            className="w-full resize-none rounded-[10px] border border-input bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            required
          />
        </div>

        <UnggahLampiran file={isian.lampiran} onPilih={pilihFile} onHapus={() => ubah('lampiran', null)} keterangan={keteranganLampiran} />

        <Button type="submit" className="h-11 w-full rounded-[10px]" disabled={mengirim || !anak.aktif}>
          {mengirim && <Loader2 className="size-4 animate-spin" />}
          Kirim pengajuan
        </Button>

        {/* TODO(desain): aturan pengajuan dan kontak pos piket tidak ada di desain; diringkas menjadi catatan kecil. */}
        <p className="text-xs text-muted-foreground">
          Pengajuan paling jauh {regulasi.maksHariMundur} hari ke belakang. Sakit lebih dari {regulasi.maksHariSakitTanpaLampiran} hari wajib
          melampirkan surat dokter.{regulasi.kontakPosPiket && ` Pertanyaan: pos piket ${regulasi.kontakPosPiket}.`}
        </p>
      </form>
    </Kartu>
  )
}
