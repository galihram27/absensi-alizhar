import { useState } from 'react'
import { Check, Copy, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type Props = {
  /** null = dialog tertutup */
  password: string | null
  /** Cara pengguna login, mis. "NIK yang terdaftar" atau "username guru.budi" */
  caraLogin: string
  onTutup: () => void
}

/** Menampilkan password sementara SEKALI agar admin bisa menyalin dan memberikannya ke pengguna. */
export function DialogPasswordSementara({ password, caraLogin, onTutup }: Props) {
  const [tersalin, setTersalin] = useState(false)

  async function salin() {
    if (!password) return
    await navigator.clipboard.writeText(password)
    setTersalin(true)
  }

  function tutup() {
    setTersalin(false)
    onTutup()
  }

  return (
    <Dialog open={password !== null} onOpenChange={(buka) => !buka && tutup()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            Password Sementara
          </DialogTitle>
          <DialogDescription>
            Salin dan berikan password ini kepada pengguna. Password <strong>hanya ditampilkan sekali</strong> dan wajib diganti
            saat login pertama.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 rounded-lg bg-muted p-3">
          <code className="flex-1 font-mono text-lg tracking-wider">{password}</code>
          <Button variant="outline" size="sm" onClick={() => void salin()}>
            {tersalin ? <Check className="size-4" /> : <Copy className="size-4" />}
            {tersalin ? 'Tersalin' : 'Salin'}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">Login menggunakan {caraLogin}.</p>

        <DialogFooter>
          <Button onClick={tutup}>Selesai</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
