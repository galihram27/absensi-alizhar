import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/AuthContext'
import { cn } from '@/lib/utils'
import type { SesiGuru, StatusSesiGuru } from '@/services/guruAmpuService'

const TAMPILAN_STATUS: Record<StatusSesiGuru, { label: string; kelas: string }> = {
  SELESAI: { label: 'Selesai', kelas: 'bg-badge-aktif text-badge-aktif-foreground' },
  BELUM_DIABSEN: { label: 'Belum diabsen', kelas: 'bg-status-terlambat/10 text-status-terlambat' },
  MENUNGGU: { label: 'Belum dimulai', kelas: 'bg-badge-nonaktif text-badge-nonaktif-foreground' },
}

/** Badge status sesi mengajar: Selesai (hijau), Belum diabsen (oranye), Belum dimulai (abu). */
export function BadgeStatusSesi({ status }: { status: StatusSesiGuru }) {
  const tampilan = TAMPILAN_STATUS[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', tampilan.kelas)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {tampilan.label}
    </span>
  )
}

/**
 * Tombol aksi satu sesi: "Lihat" untuk sesi yang sudah diabsen, "Isi absensi" untuk sesi hari ini.
 * `hariIni` = tanggal hari ini (YYYY-MM-DD) dari server.
 */
export function AksiSesi({ sesi, hariIni }: { sesi: SesiGuru; hariIni: string }) {
  const { user } = useAuth()
  const tautan = `/guru/absensi/${sesi.idJadwal}?tanggal=${sesi.tanggal}`
  // Server demo membuka absensi tanggal yang sudah lewat, jadi tombolnya ikut tampil.
  const bolehDibuka = sesi.tanggal === hariIni || (user?.modeDemo === true && sesi.tanggal < hariIni)

  if (sesi.status === 'SELESAI') {
    return (
      <Button asChild variant="outline" size="sm" className="h-8 rounded-lg bg-card">
        <Link to={tautan}>Lihat</Link>
      </Button>
    )
  }
  // TODO(desain): sesi hari lain yang belum diabsen tidak punya aksi.
  if (!bolehDibuka) return null
  return (
    <Button asChild size="sm" variant={sesi.status === 'BELUM_DIABSEN' ? 'default' : 'outline'} className="h-8 rounded-lg">
      <Link to={tautan}>Isi absensi</Link>
    </Button>
  )
}
