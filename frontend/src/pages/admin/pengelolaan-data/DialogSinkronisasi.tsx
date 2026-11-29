import { useState } from 'react'
import { CircleAlert, CircleCheck, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getErrorMessage } from '@/lib/api'
import { jalankanSinkronisasi, type HasilSinkronisasi } from '@/services/dataSekolahService'

type Props = { terbuka: boolean; onTutup: () => void; onSelesai: () => void }

// TODO(desain): dialog konfirmasi sinkronisasi belum ada di mockup (Pertanyaan Terbuka #2).
export function DialogSinkronisasi({ terbuka, onTutup, onSelesai }: Props) {
  const [berjalan, setBerjalan] = useState(false)
  const [hasil, setHasil] = useState<HasilSinkronisasi | null>(null)
  const [error, setError] = useState('')

  function tutup() {
    if (berjalan) return // jangan tutup saat proses masih berjalan
    setHasil(null)
    setError('')
    onTutup()
  }

  async function mulai() {
    setBerjalan(true)
    setError('')
    try {
      const respons = await jalankanSinkronisasi()
      setHasil(respons)
      toast.success('Sinkronisasi data berhasil.')
      onSelesai()
    } catch (err) {
      setError(getErrorMessage(err, 'Sinkronisasi gagal.'))
      toast.error('Sinkronisasi gagal.')
      onSelesai() // tetap muat ulang info sinkronisasi terakhir (status GAGAL)
    } finally {
      setBerjalan(false)
    }
  }

  return (
    <Dialog open={terbuka} onOpenChange={(buka) => !buka && tutup()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sinkronisasi Data Sekolah</DialogTitle>
          <DialogDescription>
            Data guru, kelas, dan siswa akan diperbarui dari data sekolah. Siswa yang tidak ada lagi di data sekolah
            ditandai nonaktif (tidak dihapus).
          </DialogDescription>
        </DialogHeader>

        {hasil && (
          <div className="flex items-start gap-3 rounded-lg bg-badge-aktif p-3 text-sm text-badge-aktif-foreground">
            <CircleCheck className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">Sinkronisasi selesai</p>
              <p>
                {hasil.ditambah} siswa baru • {hasil.diperbarui} diperbarui • {hasil.dinonaktifkan} dinonaktifkan
              </p>
            </div>
          </div>
        )}
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-lg bg-badge-bahaya p-3 text-sm text-badge-bahaya-foreground">
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}

        <DialogFooter>
          {hasil ? (
            <Button onClick={tutup}>Tutup</Button>
          ) : (
            <>
              <Button variant="outline" onClick={tutup} disabled={berjalan}>
                Batal
              </Button>
              <Button onClick={() => void mulai()} disabled={berjalan}>
                {berjalan ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                {berjalan ? 'Menyinkronkan…' : 'Mulai Sinkronisasi'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
