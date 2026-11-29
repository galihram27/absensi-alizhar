import { useNavigate } from 'react-router'
import { CalendarDays, ClipboardCheck, FileCheck, History, LayoutGrid, LogOut, ShieldCheck, User } from 'lucide-react'
import { ChipTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { MenuAkun } from '@/components/bersama/MenuAkun'
import { NotifikasiBell } from '@/components/bersama/NotifikasiBell'
import { useAuth } from '@/lib/AuthContext'
import { PortalShell, type ItemMenu } from './PortalShell'

const MENU: ItemMenu[] = [
  { ke: '/guru', label: 'Dashboard', ikon: LayoutGrid, end: true },
  { ke: '/guru/jadwal', label: 'Jadwal Mengajar', ikon: CalendarDays },
  { ke: '/guru/absensi', label: 'Absensi Pelajaran', ikon: ClipboardCheck },
  { ke: '/guru/riwayat', label: 'Riwayat Absensi', ikon: History },
]

export function GuruLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // TODO(desain): menu Verifikasi Izin (wali kelas) & tautan Portal Piket tidak ada di mockup.
  const menu = user?.isWaliKelas ? [...MENU, { ke: '/guru/verifikasi-izin', label: 'Verifikasi Izin', ikon: FileCheck }] : MENU
  const menuTambahan: ItemMenu[] = user?.isGuruPiket ? [{ ke: '/piket', label: 'Portal Guru Piket', ikon: ShieldCheck }] : []

  async function keluar() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <PortalShell
      labelPortal="Panel Guru"
      menu={menu}
      menuTambahan={menuTambahan}
      profil={
        <>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-accent">
              <User className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.nama}</p>
              {user?.guru?.mapel.length ? <p className="truncate text-xs text-white/80">{user.guru.mapel.join(' & ')}</p> : null}
              {user?.guru?.nip && (
                <p className="mt-1 inline-block rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px]">NIP: {user.guru.nip}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void keluar()}
            className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-sidebar-accent text-sm font-medium hover:bg-white/25"
          >
            <LogOut className="size-4" />
            Keluar Portal
          </button>
        </>
      }
      header={
        <>
          <div className="flex min-w-0 items-center gap-4">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">SMP Islam Al-Izhar Pondok Labu</p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">Portal Akademik Presensi Guru Ampu</p>
            </div>
            <ChipTahunAjaran ikon="topi" className="hidden md:inline-flex" />
          </div>
          <div className="flex shrink-0 items-center gap-2 md:gap-4">
            <NotifikasiBell />
            <MenuAkun />
          </div>
        </>
      }
    />
  )
}
