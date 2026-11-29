import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Download, FileText, Loader2, RefreshCw, UserCog, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Kartu } from '@/components/bersama/Kartu'
import { getErrorMessage } from '@/lib/api'
import { awalBulanIni, tanggalHariIni } from '@/lib/tanggal'
import { cn } from '@/lib/utils'
import { unduh } from '@/services/laporanService'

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
        <TombolUnduhLaporanBulanan />
      </div>
    </Kartu>
  )
}

/** Langsung mengunduh PDF rekap kehadiran per rombel dari tanggal 1 bulan ini sampai hari ini. */
function TombolUnduhLaporanBulanan() {
  const [mengunduh, setMengunduh] = useState(false)

  async function unduhPdf() {
    setMengunduh(true)
    try {
      await unduh('kehadiran', { dari: awalBulanIni(), sampai: tanggalHariIni() }, 'pdf')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunduh laporan bulanan.'))
    } finally {
      setMengunduh(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => void unduhPdf()}
      disabled={mengunduh}
      className="flex min-h-11 w-full items-center gap-3 rounded-lg bg-muted px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-muted/70 disabled:opacity-60"
    >
      {mengunduh ? <Loader2 className="size-5 shrink-0 animate-spin" /> : <Download className="size-5 shrink-0" />}
      <span className="flex-1">Unduh Laporan Bulanan</span>
      <FileText className="size-4 shrink-0 text-muted-foreground" />
    </button>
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
