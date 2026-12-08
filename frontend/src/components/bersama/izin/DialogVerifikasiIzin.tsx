import { useEffect, useState } from 'react'
import { Check, Loader2, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { getErrorMessage } from '@/lib/api'
import { formatTanggalSingkat } from '@/lib/tanggal'
import type { HasilVerifikasi, InputVerifikasi, PengajuanIzin, PeringatanAlfa } from '@/services/izinService'
import { RincianPengajuan } from './RincianPengajuan'

const PANJANG_MAKS_CATATAN = 255

type Props = {
  pengajuan: PengajuanIzin | null
  /** Pesan bila pengguna ini tidak berhak memverifikasi (mis. admin pada rombel berwali kelas); null = boleh. */
  alasanTidakBisa: string | null
  onVerifikasi: (id: number, input: InputVerifikasi) => Promise<HasilVerifikasi>
  onTutup: () => void
  /** Dipanggil setelah verifikasi berhasil agar daftar dimuat ulang. */
  onBerubah: () => void
}

/**
 * Rincian pengajuan + form Setujui/Tolak dengan catatan.
 * TODO(desain): halaman & dialog Verifikasi Izin belum ada di mockup.
 */
export function DialogVerifikasiIzin({ pengajuan, alasanTidakBisa, onVerifikasi, onTutup, onBerubah }: Props) {
  const [catatan, setCatatan] = useState('')
  const [mengirim, setMengirim] = useState<InputVerifikasi['status'] | null>(null)
  const [hasil, setHasil] = useState<PengajuanIzin | null>(null)
  const [peringatan, setPeringatan] = useState<PeringatanAlfa[]>([])

  // Setiap membuka pengajuan lain, mulai dari keadaan kosong.
  useEffect(() => {
    setCatatan('')
    setHasil(null)
    setPeringatan([])
  }, [pengajuan?.id])

  const tampil = hasil ?? pengajuan
  const bisaDiputuskan = tampil?.status === 'MENUNGGU' && alasanTidakBisa === null

  async function putuskan(status: InputVerifikasi['status']) {
    if (!pengajuan) return
    if (status === 'DITOLAK' && catatan.trim() === '') {
      toast.error('Tuliskan alasan penolakan agar orang tua mengetahuinya.')
      return
    }
    setMengirim(status)
    try {
      const respons = await onVerifikasi(pengajuan.id, { status, catatan: catatan.trim() || undefined })
      onBerubah()
      if (respons.peringatanAlfa.length > 0) {
        // Tetap buka dialog agar wali kelas membaca peringatan Alfa yang tidak diubah otomatis.
        setHasil(respons.pengajuan)
        setPeringatan(respons.peringatanAlfa)
        toast.warning('Izin disetujui, tetapi ada presensi Alfa yang perlu dikoreksi guru ampu.')
        return
      }
      toast.success(status === 'DISETUJUI' ? 'Pengajuan izin disetujui.' : 'Pengajuan izin ditolak.')
      onTutup()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan verifikasi.'))
    } finally {
      setMengirim(null)
    }
  }

  return (
    <Dialog open={pengajuan !== null} onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogTitle className="text-lg font-semibold">Verifikasi Pengajuan Izin</DialogTitle>
        <DialogDescription>Periksa alasan dan lampiran sebelum menyetujui atau menolak.</DialogDescription>

        {tampil && <RincianPengajuan pengajuan={tampil} />}

        {peringatan.length > 0 && <KotakPeringatanAlfa peringatan={peringatan} />}

        {tampil?.status === 'MENUNGGU' && alasanTidakBisa && (
          <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{alasanTidakBisa}</p>
        )}

        {bisaDiputuskan && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="catatan-verifikasi" className="text-sm font-semibold">
                  Catatan untuk Orang Tua
                </label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {catatan.length}/{PANJANG_MAKS_CATATAN}
                </span>
              </div>
              <textarea
                id="catatan-verifikasi"
                rows={3}
                maxLength={PANJANG_MAKS_CATATAN}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Opsional saat menyetujui; wajib saat menolak."
                className="w-full resize-none rounded-xl border border-input bg-muted/60 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" className="rounded-lg text-destructive hover:text-destructive" disabled={mengirim !== null} onClick={() => void putuskan('DITOLAK')}>
                {mengirim === 'DITOLAK' ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
                Tolak
              </Button>
              <Button className="rounded-lg" disabled={mengirim !== null} onClick={() => void putuskan('DISETUJUI')}>
                {mengirim === 'DISETUJUI' ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                Setujui
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Presensi yang sudah tersimpan Alfa tidak diubah otomatis (PLAN.md Fase 14); wali kelas diminta menghubungi guru ampu. */
function KotakPeringatanAlfa({ peringatan }: { peringatan: PeringatanAlfa[] }) {
  return (
    <div className="rounded-xl bg-badge-peringatan p-4 text-sm text-badge-peringatan-foreground" role="alert">
      <p className="flex items-center gap-2 font-semibold">
        <TriangleAlert className="size-4" />
        Presensi berikut sudah tersimpan sebagai Alfa
      </p>
      <ul className="mt-2 list-disc space-y-0.5 pl-5">
        {peringatan.map((p) => (
          <li key={`${p.tanggal}-${p.jam}`}>
            {formatTanggalSingkat(p.tanggal)} • {p.jam} • {p.mapel}
          </li>
        ))}
      </ul>
      <p className="mt-2">Status tersebut tidak diubah otomatis. Hubungi guru ampu terkait untuk mengoreksi presensinya.</p>
    </div>
  )
}
