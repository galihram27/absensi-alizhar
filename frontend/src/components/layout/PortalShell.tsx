import { useState, type ReactNode } from 'react'
import { matchPath, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { GraduationCap, LogOut, Menu, type LucideIcon } from 'lucide-react'
import { BannerModeDemo } from '@/components/bersama/BannerModeDemo'
import { useTahunAjaran } from '@/components/bersama/ChipTahunAjaran'
import { MenuAkun } from '@/components/bersama/MenuAkun'
import { NotifikasiBell } from '@/components/bersama/NotifikasiBell'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { useAuth } from '@/lib/AuthContext'
import { inisial } from '@/lib/format'
import { cn } from '@/lib/utils'
import { CariMenu } from './CariMenu'

export type ItemMenu = { ke: string; label: string; ikon: LucideIcon; end?: boolean }

/** Sekelompok menu di sidebar. Judul kosong untuk grup pertama. */
export type GrupMenu = { judul?: string; item: ItemMenu[] }

type Props = {
  /** "Panel Admin", "Portal Guru", "Portal Orang Tua" */
  labelPortal: string
  grupMenu: GrupMenu[]
  /** Nama & keterangan peran di pojok kanan atas. */
  pengguna: { nama: string; peran: string }
  /** Elemen tambahan di topbar (mis. pemilih anak). Di HP tampil di bawah bar hijau. */
  tambahanHeader?: ReactNode
  /** Kotak "Butuh bantuan?" di bawah sidebar (tidak perlu untuk admin). */
  tampilkanBantuan?: boolean
  /** Khusus Orang Tua: navigasi bawah di layar < 1024px menggantikan menu samping. */
  navBawah?: ItemMenu[]
}

export function PortalShell({ labelPortal, grupMenu, pengguna, tambahanHeader, tampilkanBantuan = false, navBawah }: Props) {
  const [drawerTerbuka, setDrawerTerbuka] = useState(false)
  const semuaMenu = grupMenu.flatMap((grup) => grup.item)
  // Di HP judul bar mengikuti label menu bawah bila ada (mis. "Beranda"), agar sama dengan yang terlihat.
  const judulHalaman = useJudulHalamanAktif(navBawah ?? semuaMenu) ?? labelPortal

  const sidebar = (
    <Sidebar
      labelPortal={labelPortal}
      grupMenu={grupMenu}
      tampilkanBantuan={tampilkanBantuan}
      onPilih={() => setDrawerTerbuka(false)}
    />
  )

  return (
    <div className="min-h-screen bg-surface lg:flex">
      <aside className="sticky top-0 hidden h-screen w-62 shrink-0 lg:block">{sidebar}</aside>

      <Sheet open={drawerTerbuka} onOpenChange={setDrawerTerbuka}>
        <SheetContent side="left" className="w-72 border-0 bg-sidebar p-0">
          <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
          <SheetDescription className="sr-only">Daftar halaman {labelPortal}</SheetDescription>
          {sidebar}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <HeaderHP
          judul={judulHalaman}
          tampilkanTombolMenu={!navBawah}
          onBukaMenu={() => setDrawerTerbuka(true)}
          pengguna={pengguna}
        />
        {tambahanHeader && <div className="border-b border-border bg-card px-4 py-2.5 lg:hidden">{tambahanHeader}</div>}

        <Topbar menu={semuaMenu} pengguna={pengguna} tambahanHeader={tambahanHeader} />

        <BannerModeDemo />

        <main className={cn('flex-1 p-4 md:p-6 lg:px-8 lg:py-7', navBawah && 'pb-24 lg:pb-7')}>
          <Outlet />
        </main>

        {navBawah && <NavBawah item={navBawah} />}
      </div>
    </div>
  )
}

/** Label menu yang cocok dengan URL sekarang (dipakai sebagai judul bar hijau di HP). */
function useJudulHalamanAktif(menu: ItemMenu[]) {
  const { pathname } = useLocation()
  const cocok = menu.filter((item) => matchPath({ path: item.ke, end: item.end ?? false }, pathname))
  // Pilih yang path-nya paling panjang, mis. "/guru/jadwal" lebih tepat daripada "/guru".
  cocok.sort((a, b) => b.ke.length - a.ke.length)
  return cocok[0]?.label
}

function Sidebar({
  labelPortal,
  grupMenu,
  tampilkanBantuan,
  onPilih,
}: {
  labelPortal: string
  grupMenu: GrupMenu[]
  tampilkanBantuan: boolean
  onPilih: () => void
}) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function keluar() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-full flex-col bg-sidebar px-3.5 py-5 text-sidebar-foreground">
      <div className="flex items-center gap-3 px-2 pb-6">
        {/* TODO(desain): ganti ikon dengan logo resmi sekolah bila sudah tersedia. */}
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-white text-primary">
          <GraduationCap className="size-[18px]" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-[15px] font-bold">Al-Izhar</p>
          <p className="truncate text-xs text-white/75">{labelPortal}</p>
        </div>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto">
        {grupMenu.map((grup, i) => (
          <div key={grup.judul ?? i} className={cn(i > 0 && 'mt-5')}>
            {grup.judul && <p className="px-3 pb-2 text-[11px] font-medium text-white/60">{grup.judul}</p>}
            <div className="space-y-1">
              {grup.item.map((item) => (
                <ItemNav key={item.ke} item={item} onKlik={onPilih} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      {tampilkanBantuan && (
        <div className="mt-4 rounded-xl bg-white/10 p-3.5 text-[13px]">
          <p className="font-semibold">Butuh bantuan?</p>
          <p className="mt-0.5 text-xs text-white/75">Hubungi admin tata usaha.</p>
        </div>
      )}

      <button
        type="button"
        onClick={() => void keluar()}
        className="mt-2.5 flex h-[42px] items-center gap-3 rounded-[10px] px-3 text-sm font-medium text-white/85 hover:bg-white/10"
      >
        <LogOut className="size-[18px]" />
        Keluar
      </button>
    </div>
  )
}

function ItemNav({ item, onKlik }: { item: ItemMenu; onKlik: () => void }) {
  const Ikon = item.ikon
  return (
    <NavLink
      to={item.ke}
      end={item.end}
      onClick={onKlik}
      className={({ isActive }) =>
        cn(
          'flex h-[42px] items-center gap-3 rounded-[10px] px-3 text-sm transition-colors',
          isActive ? 'bg-white font-semibold text-primary shadow-sm' : 'font-medium text-white/85 hover:bg-white/10',
        )
      }
    >
      <Ikon className="size-[18px] shrink-0" />
      <span className="truncate">{item.label}</span>
    </NavLink>
  )
}

/** Bar putih di atas konten (desktop): pencarian menu, tahun ajaran, notifikasi, dan akun. */
function Topbar({ menu, pengguna, tambahanHeader }: { menu: ItemMenu[]; pengguna: Props['pengguna']; tambahanHeader?: ReactNode }) {
  const tahunAjaran = useTahunAjaran()
  return (
    <header className="sticky top-0 z-20 hidden h-[68px] items-center justify-between gap-4 border-b border-border bg-card/95 px-8 backdrop-blur lg:flex">
      <CariMenu menu={menu} />
      <div className="flex shrink-0 items-center gap-3.5">
        {tambahanHeader}
        {tahunAjaran && <span className="hidden text-[13px] text-muted-foreground xl:inline">{tahunAjaran.label}</span>}
        <NotifikasiBell />
        <span className="h-9 w-px bg-border" aria-hidden="true" />
        <MenuAkun
          className="rounded-lg"
          pemicu={
            <span className="flex items-center gap-2.5 text-left">
              <AvatarInisial nama={pengguna.nama} />
              <span className="min-w-0 leading-tight">
                <span className="block max-w-44 truncate text-[13px] font-semibold">{pengguna.nama}</span>
                <span className="block max-w-44 truncate text-xs text-muted-foreground">{pengguna.peran}</span>
              </span>
            </span>
          }
        />
      </div>
    </header>
  )
}

/** Bar hijau di HP (< 1024px): tombol menu, judul halaman, notifikasi, dan akun. */
function HeaderHP({
  judul,
  tampilkanTombolMenu,
  onBukaMenu,
  pengguna,
}: {
  judul: string
  tampilkanTombolMenu: boolean
  onBukaMenu: () => void
  pengguna: Props['pengguna']
}) {
  return (
    <header className="sticky top-0 z-20 flex h-15 items-center gap-2 bg-primary px-3 text-primary-foreground lg:hidden">
      {tampilkanTombolMenu ? (
        <button
          type="button"
          onClick={onBukaMenu}
          aria-label="Buka menu"
          className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-white/10"
        >
          <Menu className="size-5" />
        </button>
      ) : (
        <span className="w-1" aria-hidden="true" />
      )}
      <p className="min-w-0 flex-1 truncate text-base font-semibold">{judul}</p>
      <NotifikasiBell terang />
      <MenuAkun pemicu={<AvatarInisial nama={pengguna.nama} terang />} />
    </header>
  )
}

function AvatarInisial({ nama, terang = false }: { nama: string; terang?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold',
        terang ? 'bg-white/15 text-white' : 'bg-primary/10 text-primary',
      )}
    >
      {inisial(nama)}
    </span>
  )
}

function NavBawah({ item }: { item: ItemMenu[] }) {
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-30 grid border-t border-border bg-card px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(16_24_40/0.05)] lg:hidden"
      style={{ gridTemplateColumns: `repeat(${item.length}, minmax(0, 1fr))` }}
    >
      {item.map(({ ke, label, ikon: Ikon, end }) => (
        <NavLink
          key={ke}
          to={ke}
          end={end}
          className={({ isActive }) =>
            cn('flex flex-col items-center gap-1 py-2.5 text-[11px]', isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground')
          }
        >
          {({ isActive }) => (
            <>
              {/* Penanda aktif berbentuk pil di belakang ikon. */}
              <span className={cn('inline-flex h-7 w-10 items-center justify-center rounded-full', isActive && 'bg-primary/10')}>
                <Ikon className="size-[18px]" />
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
