import type { ReactNode } from 'react'
import { StatusBadge } from '@/components/bersama/StatusBadge'
import { inisial } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Anak } from '@/services/portalOrangTuaService'

/** Lingkaran inisial murid (hijau muda), dipakai kartu murid di semua halaman Orang Tua. */
export function AvatarMurid({ nama, className }: { nama: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-status-hadir/30 bg-badge-aktif font-bold text-badge-aktif-foreground',
        className,
      )}
    >
      {inisial(nama)}
    </span>
  )
}

/** Kartu murid versi mobile: nama, kelas, NIS, wali kelas, badge status akun, dan isi tambahan di bawah. */
export function KartuMurid({ murid, kanan, children, className }: { murid: Anak; kanan?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border bg-card p-4 shadow-sm', className)}>
      <div className="flex items-start gap-3">
        <AvatarMurid nama={murid.nama} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{murid.nama}</p>
          <p className="text-sm text-muted-foreground">
            Kelas {murid.kelas} • NIS: {murid.nis}
          </p>
          {murid.waliKelas && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-primary">
              <span className="size-1.5 rounded-full bg-status-hadir" aria-hidden="true" />
              Wali Kelas: {murid.waliKelas}
            </p>
          )}
        </div>
        {kanan ?? <StatusBadge aktif={murid.aktif} />}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  )
}
