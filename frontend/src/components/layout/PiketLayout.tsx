import { useNavigate } from 'react-router'
import { BookOpen, CalendarCheck, GraduationCap, LayoutGrid, LogOut, User } from 'lucide-react'
import { ChipTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { ChipTanggal } from '@/components/bersama/ChipTanggal'
import { MenuAkun } from '@/components/bersama/MenuAkun'
import { NotifikasiBell } from '@/components/bersama/NotifikasiBell'
import { useAuth } from '@/lib/AuthContext'
import { PortalShell, type ItemMenu } from './PortalShell'

const MENU: ItemMenu[] = [
  { ke: '/piket', label: 'Dashboard', ikon: LayoutGrid, end: true },
  { ke: '/piket/catat', label: 'Catat Keterlambatan', ikon: CalendarCheck },
  { ke: '/piket/riwayat', label: 'Riwayat & Pembinaan', ikon: BookOpen },
]

// TODO(desain): tautan kembali ke Portal Guru Ampu tidak ada di mockup.
const MENU_TAMBAHAN: ItemMenu[] = [{ ke: '/guru', label: 'Portal Guru Ampu', ikon: GraduationCap }]

export function PiketLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function keluar() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <PortalShell
      labelPortal="Panel Guru Piket"
      menu={MENU}
      menuTambahan={MENU_TAMBAHAN}
      profil={
        <>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-accent">
              <User className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.nama}</p>
              {user?.guru?.nip && <p className="truncate text-xs text-white/80">NIP. {user.guru.nip}</p>}
              <p className="text-xs text-white/80">Piket Kedisiplinan</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void keluar()}
            className="mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/40 text-sm font-medium hover:bg-white/10"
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
              <p className="truncate text-base font-semibold text-primary">Portal Guru Piket Kedisiplinan</p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">SMP Islam Al-Izhar Pondok Labu</p>
            </div>
            <ChipTahunAjaran className="hidden md:inline-flex" />
          </div>
          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <ChipTanggal polos className="hidden xl:inline-flex" />
            <NotifikasiBell />
            <MenuAkun />
          </div>
        </>
      }
    />
  )
}
