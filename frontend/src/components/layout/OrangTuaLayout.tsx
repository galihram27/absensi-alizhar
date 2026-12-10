import { CircleCheck, Clock, FileText, Home, LayoutGrid } from 'lucide-react'
import { AnakTerpilihProvider, useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { useAuth } from '@/lib/AuthContext'
import { PemilihAnak } from './PemilihAnak'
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
  const { daftar, anak } = useAnakTerpilih()

  const peran = anak ? `Wali ${anak.nama} · ${anak.kelas}` : 'Orang Tua'
  // Pemilih anak hanya muncul bila orang tua punya lebih dari satu anak.
  const tambahanHeader = daftar.length > 1 ? <PemilihAnak className="w-full lg:w-auto" /> : undefined

  return (
    <PortalShell
      labelPortal="Portal Orang Tua"
      grupMenu={GRUP_MENU}
      pengguna={{ nama: user?.nama ?? '', peran }}
      tambahanHeader={tambahanHeader}
      tampilkanBantuan
      navBawah={NAV_BAWAH}
    />
  )
}
