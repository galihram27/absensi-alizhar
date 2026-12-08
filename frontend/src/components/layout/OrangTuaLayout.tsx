import { useNavigate } from 'react-router'
import { CircleCheck, Clock, FileText, LayoutGrid, LogOut, User } from 'lucide-react'
import { ChipTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { LogoAlizhar } from '@/components/bersama/LogoAlizhar'
import { MenuAkun } from '@/components/bersama/MenuAkun'
import { NotifikasiBell } from '@/components/bersama/NotifikasiBell'
import { AnakTerpilihProvider, useAnakTerpilih } from '@/lib/AnakTerpilihContext'
import { useAuth } from '@/lib/AuthContext'
import { inisial } from '@/lib/format'
import { PemilihAnak } from './PemilihAnak'
import { PortalShell, type ItemMenu } from './PortalShell'

const MENU: ItemMenu[] = [
  { ke: '/orang-tua', label: 'Dashboard', ikon: LayoutGrid, end: true },
  { ke: '/orang-tua/kehadiran', label: 'Kehadiran & Presensi', ikon: CircleCheck },
  { ke: '/orang-tua/riwayat', label: 'Riwayat Presensi', ikon: Clock },
  { ke: '/orang-tua/izin', label: 'Pengajuan Izin', ikon: FileText },
]

const BOTTOM_NAV: ItemMenu[] = [
  { ke: '/orang-tua', label: 'Dashboard', ikon: LayoutGrid, end: true },
  { ke: '/orang-tua/kehadiran', label: 'Presensi', ikon: CircleCheck },
  { ke: '/orang-tua/riwayat', label: 'Riwayat', ikon: Clock },
  { ke: '/orang-tua/izin', label: 'Ajukan Izin', ikon: FileText },
]

function AvatarInisial({ nama, besar = false }: { nama: string; besar?: boolean }) {
  return (
    <span
      className={
        besar
          ? 'inline-flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-accent-yellow bg-badge-peringatan text-sm font-bold text-foreground'
          : 'inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground'
      }
    >
      {inisial(nama)}
    </span>
  )
}

export function OrangTuaLayout() {
  return (
    <AnakTerpilihProvider>
      <IsiOrangTuaLayout />
    </AnakTerpilihProvider>
  )
}

function IsiOrangTuaLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { anak: anakTerpilih } = useAnakTerpilih()

  async function keluar() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <PortalShell
      labelPortal="Portal Orang Tua"
      badgeSmp
      warna="tua"
      menu={MENU}
      profil={
        <div className="flex items-center gap-3">
          <AvatarInisial nama={user?.nama ?? ''} besar />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.nama}</p>
            {anakTerpilih && (
              <p className="truncate text-xs text-white/80">
                Wali {anakTerpilih.nama} {anakTerpilih.kelas}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void keluar()}
            aria-label="Keluar"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
          >
            <LogOut className="size-5" />
          </button>
        </div>
      }
      header={
        <>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-primary md:text-lg">SMP Islam Al-Izhar Pondok Labu</p>
            <p className="truncate text-xs text-muted-foreground">Sistem Pemantauan Presensi Real-Time Peserta Didik</p>
          </div>
          <div className="flex shrink-0 items-center gap-3 md:gap-4">
            <PemilihAnak />
            <ChipTahunAjaran varian="abu" ikon="kalender" className="hidden xl:inline-flex" />
            <NotifikasiBell />
            <span className="hidden h-8 w-px bg-border md:block" aria-hidden="true" />
            <MenuAkun
              pemicu={
                <span className="flex items-center gap-3 text-left">
                  <AvatarInisial nama={user?.nama ?? ''} />
                  <span className="hidden min-w-0 md:block">
                    <span className="block max-w-40 truncate text-sm font-semibold">{user?.nama}</span>
                    <span className="block text-xs text-muted-foreground">Orang Tua Siswa</span>
                  </span>
                </span>
              }
            />
          </div>
        </>
      }
      mobile={{
        bottomNav: BOTTOM_NAV,
        header: (
          <div className="rounded-b-3xl bg-primary-strong px-4 py-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <LogoAlizhar ukuran="sm" className="border-white/40 bg-white/10" />
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-bold leading-tight">
                    Al-Izhar
                    <span className="rounded bg-accent-yellow px-1.5 py-0.5 text-[10px] leading-none font-bold text-foreground">SMP</span>
                  </p>
                  <p className="text-xs text-white/80">Portal Orang Tua</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <NotifikasiBell terang />
                <MenuAkun
                  pemicu={
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-white/15 text-white">
                      <User className="size-5" />
                    </span>
                  }
                />
              </div>
            </div>
            <PemilihAnak terang className="mt-3 w-full" />
          </div>
        ),
      }}
    />
  )
}
