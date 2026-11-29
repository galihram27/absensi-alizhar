import { Link } from 'react-router'
import { SearchX, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/AuthContext'
import { berandaRole } from '@/services/authService'

// TODO(desain): halaman 403/404 belum ada di mockup.
function HalamanStatus({ kode, judul, pesan, ikon: Ikon }: { kode: string; judul: string; pesan: string; ikon: typeof SearchX }) {
  const { user } = useAuth()
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-border/60">
        <Ikon className="mx-auto size-12 text-muted-foreground" />
        <p className="mt-4 text-sm font-semibold text-primary">{kode}</p>
        <h1 className="mt-1 text-2xl font-bold">{judul}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pesan}</p>
        <Button asChild className="mt-6 rounded-lg">
          <Link to={user ? berandaRole(user.role) : '/login'}>{user ? 'Kembali ke Beranda' : 'Ke Halaman Masuk'}</Link>
        </Button>
      </div>
    </main>
  )
}

export function Terlarang() {
  return <HalamanStatus kode="403" judul="Akses ditolak" pesan="Anda tidak memiliki akses ke halaman ini." ikon={ShieldAlert} />
}

export function TidakDitemukan() {
  return <HalamanStatus kode="404" judul="Halaman tidak ditemukan" pesan="Alamat yang Anda buka tidak tersedia." ikon={SearchX} />
}
