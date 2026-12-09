import { useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { Menu, type LucideIcon } from 'lucide-react'
import { BannerModeDemo } from '@/components/bersama/BannerModeDemo'
import { LogoAlizhar } from '@/components/bersama/LogoAlizhar'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

export type ItemMenu = { ke: string; label: string; ikon: LucideIcon; end?: boolean }

type Props = {
  /** "Panel Admin", "Panel Guru", "Panel Guru Piket", "Portal Orang Tua" */
  labelPortal: string
  badgeSmp?: boolean
  /** Portal Orang Tua memakai hijau lebih tua. */
  warna?: 'standar' | 'tua'
  menu: ItemMenu[]
  /** Tautan tambahan di bawah menu utama (mis. pindah ke Portal Piket). */
  menuTambahan?: ItemMenu[]
  /** Kartu profil + tombol keluar di bagian bawah sidebar. */
  profil: ReactNode
  /** Isi header atas desktop (kiri & kanan). */
  header: ReactNode
  /** Khusus Orang Tua: header hijau & bottom navigation di layar < 1024px. */
  mobile?: { header: ReactNode; bottomNav: ItemMenu[] }
}

export function PortalShell({ labelPortal, badgeSmp, warna = 'standar', menu, menuTambahan, profil, header, mobile }: Props) {
  const [drawerTerbuka, setDrawerTerbuka] = useState(false)
  const latarSidebar = warna === 'tua' ? 'bg-primary-strong' : 'bg-sidebar'

  const isiSidebar = (
    <div className={cn('flex h-full flex-col text-sidebar-foreground', latarSidebar)}>
      <div className="mx-4 flex items-center gap-3 border-b border-sidebar-border px-2 py-5">
        <LogoAlizhar />
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-lg leading-tight font-bold">
            Al-Izhar
            {badgeSmp && (
              <span className="rounded bg-accent-yellow px-1.5 py-0.5 text-[10px] leading-none font-bold text-foreground">SMP</span>
            )}
          </p>
          <p className="text-xs text-white/80">{labelPortal}</p>
        </div>
      </div>

      <nav aria-label="Menu utama" className="flex-1 space-y-1.5 overflow-y-auto px-4 py-5">
        {menu.map((item) => (
          <ItemNav key={item.ke} item={item} onKlik={() => setDrawerTerbuka(false)} />
        ))}
        {menuTambahan && menuTambahan.length > 0 && (
          <div className="mt-4 space-y-1.5 border-t border-sidebar-border pt-4">
            {menuTambahan.map((item) => (
              <ItemNav key={item.ke} item={item} onKlik={() => setDrawerTerbuka(false)} />
            ))}
          </div>
        )}
      </nav>

      <div className="mx-4 border-t border-sidebar-border px-2 py-5">{profil}</div>
    </div>
  )

  return (
    <div className="min-h-screen bg-surface lg:flex">
      <aside className="sticky top-0 hidden h-screen w-66 shrink-0 lg:block">{isiSidebar}</aside>

      <Sheet open={drawerTerbuka} onOpenChange={setDrawerTerbuka}>
        <SheetContent side="left" className={cn('w-72 border-0 p-0', latarSidebar)}>
          <SheetTitle className="sr-only">Menu navigasi</SheetTitle>
          <SheetDescription className="sr-only">Daftar halaman {labelPortal}</SheetDescription>
          {isiSidebar}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {mobile && <div className="lg:hidden">{mobile.header}</div>}

        <header
          className={cn(
            'sticky top-0 z-20 items-center gap-3 border-b border-border bg-card px-4 py-3 md:px-8 md:py-4',
            mobile ? 'hidden lg:flex' : 'flex',
          )}
        >
          {!mobile && (
            <button
              type="button"
              onClick={() => setDrawerTerbuka(true)}
              aria-label="Buka menu"
              className="-ml-1 inline-flex size-10 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
            >
              <Menu className="size-5" />
            </button>
          )}
          <div className="flex min-w-0 flex-1 items-center justify-between gap-4">{header}</div>
        </header>

        <BannerModeDemo />

        <main className={cn('flex-1 p-4 md:p-6 lg:p-8', mobile && 'pb-24 lg:pb-8')}>
          <Outlet />
        </main>

        {mobile && <BottomNav item={mobile.bottomNav} />}
      </div>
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
          'flex min-h-11 items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition-colors',
          isActive
            ? 'border-white/60 bg-sidebar-accent font-semibold'
            : 'border-transparent font-medium text-white/90 hover:bg-white/10',
        )
      }
    >
      <Ikon className="size-5 shrink-0" />
      {item.label}
    </NavLink>
  )
}

function BottomNav({ item }: { item: ItemMenu[] }) {
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-30 grid border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      style={{ gridTemplateColumns: `repeat(${item.length}, minmax(0, 1fr))` }}
    >
      {item.map(({ ke, label, ikon: Ikon, end }) => (
        <NavLink
          key={ke}
          to={ke}
          end={end}
          className={({ isActive }) =>
            cn(
              'relative flex flex-col items-center gap-1 py-2.5 text-xs',
              isActive ? 'font-semibold text-primary' : 'text-muted-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <span className="absolute top-0 h-1 w-10 rounded-b-full bg-primary" aria-hidden="true" />}
              <Ikon className="size-5" />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
