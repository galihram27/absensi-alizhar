import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Kartu putih standar di area kerja semua portal: sudut 14px, garis tipis, bayangan sangat halus.
 * `tanpaPadding` untuk kartu yang isinya menempel ke tepi (tabel, daftar) dan memakai KepalaKartu.
 */
export function Kartu({ children, className, tanpaPadding = false }: { children: ReactNode; className?: string; tanpaPadding?: boolean }) {
  return (
    <section className={cn('rounded-xl border border-border bg-card shadow-xs', !tanpaPadding && 'p-5 md:p-6', className)}>
      {children}
    </section>
  )
}

/** Baris judul kartu bergaris bawah, untuk kartu `tanpaPadding` yang isinya tabel atau daftar. */
export function KepalaKartu({ judul, kanan }: { judul: string; kanan?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-5 py-4">
      <h2 className="text-[15.5px] font-bold">{judul}</h2>
      {kanan && <div className="shrink-0 text-xs text-muted-foreground">{kanan}</div>}
    </div>
  )
}
