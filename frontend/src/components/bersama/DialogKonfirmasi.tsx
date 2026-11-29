import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type Props = {
  terbuka: boolean
  judul: string
  /** Wajib menyebut nama objek yang akan dihapus/diubah. */
  pesan: ReactNode
  labelAksi: string
  berbahaya?: boolean
  memproses?: boolean
  onKonfirmasi: () => void
  onBatal: () => void
}

/** Dialog "Yakin?" sebelum aksi penting (hapus, reset password, dll). */
export function DialogKonfirmasi({ terbuka, judul, pesan, labelAksi, berbahaya, memproses, onKonfirmasi, onBatal }: Props) {
  return (
    <Dialog open={terbuka} onOpenChange={(buka) => !buka && !memproses && onBatal()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{judul}</DialogTitle>
          <DialogDescription asChild>
            <div className="text-sm text-muted-foreground">{pesan}</div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onBatal} disabled={memproses}>
            Batal
          </Button>
          <Button
            onClick={onKonfirmasi}
            disabled={memproses}
            // Aksi berbahaya (hapus, reset password, lepas) memakai tombol merah penuh agar jelas berbeda.
            className={berbahaya ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : undefined}
          >
            {memproses && <Loader2 className="size-4 animate-spin" />}
            {labelAksi}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
