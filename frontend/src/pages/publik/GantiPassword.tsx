import { useId, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, CircleAlert, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage } from '@/lib/api'
import { useAuth } from '@/lib/AuthContext'
import { berandaRole, gantiPassword } from '@/services/authService'

// TODO(desain): halaman Ganti Password belum ada di mockup; mengikuti gaya kartu Login.
export default function GantiPassword() {
  const { user, muatUlang } = useAuth()
  const navigate = useNavigate()
  const id = useId()
  const [lama, setLama] = useState('')
  const [baru, setBaru] = useState('')
  const [konfirmasi, setKonfirmasi] = useState('')
  const [error, setError] = useState('')
  const [mengirim, setMengirim] = useState(false)

  const wajib = user?.harusGantiPassword ?? false
  const beranda = user ? berandaRole(user.role) : '/login'

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!lama || !baru || !konfirmasi) return setError('Semua kolom wajib diisi.')
    if (baru.length < 8) return setError('Kata sandi baru minimal 8 karakter.')
    if (baru !== konfirmasi) return setError('Konfirmasi kata sandi tidak sama.')
    if (baru === lama) return setError('Kata sandi baru harus berbeda dari kata sandi lama.')

    setMengirim(true)
    try {
      await gantiPassword({ passwordLama: lama, passwordBaru: baru })
      await muatUlang()
      toast.success('Kata sandi berhasil diubah.')
      navigate(beranda, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal mengubah kata sandi.'))
    } finally {
      setMengirim(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border/60 sm:p-8">
        {!wajib && (
          <Link to={beranda} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" />
            Kembali
          </Link>
        )}
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-badge-aktif text-primary">
          <KeyRound className="size-5" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Ganti Kata Sandi</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {wajib
            ? 'Kata sandi Anda baru diatur ulang oleh Tata Usaha. Buat kata sandi baru sebelum melanjutkan.'
            : 'Gunakan minimal 8 karakter yang mudah Anda ingat namun sulit ditebak orang lain.'}
        </p>

        <form onSubmit={kirim} noValidate className="mt-6 space-y-4">
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg bg-badge-bahaya px-3 py-2.5 text-sm text-badge-bahaya-foreground">
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          )}
          <Kolom id={`${id}-lama`} label="Kata sandi saat ini" nilai={lama} onUbah={setLama} autoComplete="current-password" />
          <Kolom id={`${id}-baru`} label="Kata sandi baru" nilai={baru} onUbah={setBaru} autoComplete="new-password" />
          <Kolom id={`${id}-konfirmasi`} label="Ulangi kata sandi baru" nilai={konfirmasi} onUbah={setKonfirmasi} autoComplete="new-password" />
          <Button type="submit" disabled={mengirim} className="h-11 w-full rounded-lg font-semibold">
            {mengirim && <Loader2 className="size-4 animate-spin" />}
            Simpan Kata Sandi
          </Button>
        </form>
      </div>
    </main>
  )
}

function Kolom(props: { id: string; label: string; nilai: string; onUbah: (v: string) => void; autoComplete: string }) {
  const [terlihat, setTerlihat] = useState(false)
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <div className="relative">
        <Input
          id={props.id}
          type={terlihat ? 'text' : 'password'}
          value={props.nilai}
          onChange={(e) => props.onUbah(e.target.value)}
          autoComplete={props.autoComplete}
          className="h-11 rounded-lg bg-muted/60 pr-11"
        />
        <button
          type="button"
          onClick={() => setTerlihat((v) => !v)}
          aria-label={terlihat ? `Sembunyikan ${props.label.toLowerCase()}` : `Tampilkan ${props.label.toLowerCase()}`}
          aria-controls={props.id}
          aria-pressed={terlihat}
          className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {terlihat ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  )
}
