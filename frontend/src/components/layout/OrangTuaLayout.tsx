import { CircleCheck, Clock, FileText, Home, LayoutGrid } from 'lucide-react'
import { AnakTerpilihProvider, useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { useAuth } from '@/lib/AuthContext'
import { PortalShell, type GrupMenu, type ItemMenu } from './PortalShell'

const GRUP_MENU: GrupMenu[] = [
  {
    item: [
      { ke: '/orang-tua', label: 'Dashboard', ikon: LayoutGrid, end: true },
      { ke: '/orang-tua/kehadiran', label: 'Kehadiran', ikon: CircleCheck },
      { ke: '/orang-tua/riwayat', label: 'Riwayat Presensi', ikon: Clock },
      { ke: '/orang-tua/izin', label: 'Pengajuan Izin', ikon: FileText },
    ],
  },
]

const NAV_BAWAH: ItemMenu[] = [
  { ke: '/orang-tua', label: 'Beranda', ikon: Home, end: true },
  { ke: '/orang-tua/kehadiran', label: 'Kehadiran', ikon: CircleCheck },
  { ke: '/orang-tua/riwayat', label: 'Riwayat', ikon: Clock },
  { ke: '/orang-tua/izin', label: 'Izin', ikon: FileText },
]

export function OrangTuaLayout() {
  return (
    <AnakTerpilihProvider>
      <IsiOrangTuaLayout />
    </AnakTerpilihProvider>
  )
}

function IsiOrangTuaLayout() {
  const { user } = useAuth()
  const { anak } = useAnakTerpilih()

  const peran = anak ? `Wali ${anak.nama} · ${anak.kelas}` : 'Orang Tua'

  return (
    <PortalShell
      labelPortal="Portal Orang Tua"
      grupMenu={GRUP_MENU}
      pengguna={{ nama: user?.nama ?? '', peran }}
      tampilkanBantuan
      navBawah={NAV_BAWAH}
    />
  )
}
