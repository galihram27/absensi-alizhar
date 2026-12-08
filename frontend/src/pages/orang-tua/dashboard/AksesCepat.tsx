import { Link } from 'react-router'
import { Bell, CalendarDays, ChevronRight, FileText } from 'lucide-react'

/** Kartu "Akses Cepat Orang Tua" (desktop). */
export function AksesCepat() {
  return (
    <section className="hidden rounded-xl bg-card p-5 shadow-sm lg:block">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide uppercase">Akses Cepat Orang Tua</h2>
        <span className="rounded-md bg-badge-aktif px-2 py-0.5 text-xs font-medium text-badge-aktif-foreground">Shortcut</span>
      </div>
      <div className="space-y-2.5">
        <Link to="/orang-tua/izin" className="flex items-center gap-3 rounded-xl bg-primary p-3 text-primary-foreground hover:bg-primary/90">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/15">
            <FileText className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Ajukan Izin / Sakit Online</span>
            <span className="block text-xs text-white/80">Kirim surat izin ke Wali Kelas</span>
          </span>
          <ChevronRight className="size-4" />
        </Link>
        <Link to="/orang-tua/riwayat" className="flex items-center gap-3 rounded-xl border p-3 hover:bg-muted">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-badge-aktif text-primary">
            <CalendarDays className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Cek Riwayat &amp; Rekap Presensi</span>
            <span className="block text-xs text-muted-foreground">Lihat riwayat harian &amp; ringkasan per bulan</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
        <div className="flex items-center gap-3 rounded-xl border p-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-badge-aktif text-primary">
            <Bell className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              Notifikasi Kehadiran Real-Time
              <span className="size-2 rounded-full bg-status-hadir" aria-hidden="true" />
            </span>
            {/* TODO(desain): mockup menyebut "Web & Email"; saat ini hanya lonceng di aplikasi (PLAN.md Pertanyaan Terbuka #13). */}
            <span className="block text-xs text-muted-foreground">Aktif • Lonceng notifikasi di aplikasi</span>
          </span>
        </div>
      </div>
    </section>
  )
}
