import { ChartColumn, Database, FileCheck, LayoutGrid, UserCog, Users } from 'lucide-react'
import { useAuth } from '@/lib/AuthContext'
import { PortalShell, type GrupMenu } from './PortalShell'

const GRUP_MENU: GrupMenu[] = [
  {
    item: [
      { ke: '/admin', label: 'Dashboard', ikon: LayoutGrid, end: true },
      { ke: '/admin/data', label: 'Data Siswa', ikon: Database },
      { ke: '/admin/orang-tua', label: 'Data Orang Tua', ikon: Users },
      { ke: '/admin/akun', label: 'Kelola Akun', ikon: UserCog },
      { ke: '/admin/izin', label: 'Pengajuan Izin', ikon: FileCheck },
      { ke: '/admin/laporan', label: 'Laporan', ikon: ChartColumn },
    ],
  },
]

export function AdminLayout() {
  const { user } = useAuth()
  return <PortalShell labelPortal="Panel Admin" grupMenu={GRUP_MENU} pengguna={{ nama: user?.nama ?? '', peran: 'Administrator' }} />
}
