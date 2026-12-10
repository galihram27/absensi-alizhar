import { BookOpen, CalendarCheck, CalendarDays, ClipboardCheck, FileCheck, History, LayoutGrid, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/lib/AuthContext'
import { PortalShell, type GrupMenu, type ItemMenu } from './PortalShell'

const MENU_GURU: ItemMenu[] = [
  { ke: '/guru', label: 'Dashboard', ikon: LayoutGrid, end: true },
  { ke: '/guru/jadwal', label: 'Jadwal Mengajar', ikon: CalendarDays },
  { ke: '/guru/absensi', label: 'Absensi Pelajaran', ikon: ClipboardCheck },
  { ke: '/guru/riwayat', label: 'Riwayat Absensi', ikon: History },
]

const MENU_VERIFIKASI_IZIN: ItemMenu = { ke: '/guru/verifikasi-izin', label: 'Verifikasi Izin', ikon: FileCheck }

const MENU_PIKET: ItemMenu[] = [
  { ke: '/piket', label: 'Dashboard Piket', ikon: ShieldCheck, end: true },
  { ke: '/piket/catat', label: 'Catat Keterlambatan', ikon: CalendarCheck },
  { ke: '/piket/riwayat', label: 'Riwayat & Pembinaan', ikon: BookOpen },
]

/**
 * Satu kerangka untuk Portal Guru (/guru) dan menu Guru Piket (/piket).
 * Guru yang punya jadwal piket melihat grup menu "Guru Piket" di sidebar yang sama.
 */
export function GuruLayout() {
  const { user } = useAuth()

  const menuGuru = user?.isWaliKelas ? [...MENU_GURU, MENU_VERIFIKASI_IZIN] : MENU_GURU
  const grupMenu: GrupMenu[] = [{ item: menuGuru }]
  if (user?.isGuruPiket) grupMenu.push({ judul: 'Guru Piket', item: MENU_PIKET })

  const mapel = user?.guru?.mapel ?? []
  const peran = mapel.length > 0 ? `Guru ${mapel.join(' & ')}` : 'Guru'

  return (
    <PortalShell labelPortal="Portal Guru" grupMenu={grupMenu} pengguna={{ nama: user?.nama ?? '', peran }} tampilkanBantuan />
  )
}
