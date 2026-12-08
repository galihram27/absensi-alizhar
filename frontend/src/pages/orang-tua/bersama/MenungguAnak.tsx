import { Loader2 } from 'lucide-react'
import { KotakError } from '@/components/bersama/KotakError'
import { useAnakTerpilih } from '@/lib/AnakTerpilihContext'

/**
 * Tampilan selama daftar anak dimuat, gagal dimuat, atau kosong.
 * Mengembalikan null bila anak terpilih sudah siap (halaman boleh dirender).
 */
export function MenungguAnak() {
  const { anak, memuat, gagal, muatUlang } = useAnakTerpilih()
  if (anak) return null
  if (memuat) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" />
        Memuat data anak…
      </div>
    )
  }
  if (gagal) return <KotakError pesan="Gagal memuat data anak." onCobaLagi={muatUlang} />
  // TODO(desain): keadaan akun orang tua tanpa anak terhubung tidak ada di mockup.
  return (
    <div className="rounded-xl bg-card p-8 text-center shadow-sm">
      <p className="font-semibold">Belum ada siswa yang terhubung ke akun ini.</p>
      <p className="mt-1 text-sm text-muted-foreground">Hubungi Tata Usaha sekolah untuk menghubungkan data anak Anda.</p>
    </div>
  )
}
