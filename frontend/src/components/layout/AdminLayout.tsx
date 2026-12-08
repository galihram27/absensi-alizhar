import { useNavigate } from 'react-router'
import { ChartColumn, Database, FileCheck, LayoutGrid, LogOut, User, UserCog, Users } from 'lucide-react'
import { ChipTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { MenuAkun } from '@/components/bersama/MenuAkun'
import { NotifikasiBell } from '@/components/bersama/NotifikasiBell'
import { useAuth } from '@/lib/AuthContext'
import { PortalShell, type ItemMenu } from './PortalShell'

const MENU: ItemMenu[] = [
  { ke: '/admin', label: 'Dashboard', ikon: LayoutGrid, end: true },
  { ke: '/admin/data', label: 'Pengelolaan Data', ikon: Database },
  { ke: '/admin/orang-tua', label: 'Data Orang Tua', ikon: Users },
  { ke: '/admin/akun', label: 'Kelola Akun', ikon: UserCog },
  { ke: '/admin/laporan', label: 'Laporan', ikon: ChartColumn },
  // TODO(desain): menu Pengajuan Izin tidak ada di mockup sidebar admin.
  { ke: '/admin/izin', label: 'Pengajuan Izin', ikon: FileCheck },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function keluar() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <PortalShell
      labelPortal="Panel Admin"
      menu={MENU}
      profil={
        <>
          <div className="flex items-center gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-accent">
              <User className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.nama}</p>
              {/* TODO(desain): mockup menulis jabatan "Admin Tata Usaha"; skema tidak menyimpan jabatan. */}
              <p className="text-xs text-white/80">Administrator</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void keluar()}
            className="mt-4 flex min-h-10 w-full items-center gap-3 rounded-lg px-2 text-sm font-medium hover:bg-white/10"
          >
            <LogOut className="size-5" />
            Keluar
          </button>
        </>
      }
      header={
        <>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold md:text-lg">SMP Islam Al-Izhar Pondok Labu</p>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">Sistem Pemantauan Presensi Real-Time Peserta Didik</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 md:gap-4">
            <ChipTahunAjaran className="hidden md:inline-flex" />
            <NotifikasiBell />
            <MenuAkun />
          </div>
        </>
      }
    />
  )
}
