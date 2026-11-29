import { Link } from 'react-router'
import { ArrowRight, Download, FileText, RefreshCw, UserCog, type LucideIcon } from 'lucide-react'
import { Kartu } from '@/components/bersama/Kartu'
import { cn } from '@/lib/utils'

/** Kartu "Akses Cepat Admin". */
export function KartuAksesCepat() {
  return (
    <Kartu className="h-fit">
      <h2 className="text-lg font-semibold">Akses Cepat Admin</h2>
      <p className="mb-4 text-xs text-muted-foreground">Tindakan administratif utama</p>

      <div className="space-y-3">
        {/* Mockup: "Tambah Siswa Baru" — diganti karena murid selalu dari data sekolah (PLAN.md Fase 6). TODO(desain) */}
        <TombolAkses ke="/admin/data?sinkron=1" ikon={RefreshCw} label="Sinkronisasi Data" utama />
        <TombolAkses ke="/admin/akun" ikon={UserCog} label="Kelola Akun Pengguna" utama />
        {/* TODO: unduh PDF rekap bulan berjalan langsung dari sini setelah Laporan selesai (Fase 9). */}
        <TombolAkses ke="/admin/laporan" ikon={Download} label="Unduh Laporan Bulanan" ikonKanan={FileText} />
      </div>
    </Kartu>
  )
}

type PropsTombol = {
  ke: string
  ikon: LucideIcon
  label: string
  /** Tombol hijau (utama) atau abu (sekunder). */
  utama?: boolean
  ikonKanan?: LucideIcon
}

function TombolAkses({ ke, ikon: Ikon, label, utama = false, ikonKanan: IkonKanan = ArrowRight }: PropsTombol) {
  const warna = utama ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-muted text-foreground hover:bg-muted/70'

  return (
    <Link to={ke} className={cn('flex min-h-11 items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold transition-colors', warna)}>
      <Ikon className="size-5 shrink-0" />
      <span className="flex-1">{label}</span>
      <IkonKanan className={cn('size-4 shrink-0', !utama && 'text-muted-foreground')} />
    </Link>
  )
}
