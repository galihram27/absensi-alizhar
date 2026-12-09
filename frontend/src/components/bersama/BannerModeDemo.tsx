import { FlaskConical } from 'lucide-react'
import { useAuth } from '@/lib/AuthContext'

/**
 * Pita peringatan di atas isi halaman saat server berjalan dengan MODE_DEMO=true (PLAN.md Fase 15 butir 8).
 * TODO(desain): banner mode demo tidak ada di mockup.
 */
export function BannerModeDemo() {
  const { user } = useAuth()
  if (!user?.modeDemo) return null
  return (
    <div role="note" className="flex items-start gap-2 border-b border-border bg-badge-peringatan px-4 py-2 text-xs text-badge-peringatan-foreground md:px-8 md:text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-semibold">Mode Demo</span> — aturan jam sekolah dinonaktifkan untuk uji coba. Akun dipakai bersama, jadi
        data yang Anda isi bisa terlihat atau diubah penguji lain.
      </p>
    </div>
  )
}
