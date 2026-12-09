import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Kartu putih standar di area kerja semua portal. */
export function Kartu({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-xl bg-card p-5 shadow-sm md:p-6', className)}>{children}</section>
}

/** Judul + sub-judul kartu, dengan elemen opsional di kanan (chip/tautan). */
export function JudulKartu({ judul, subjudul, kanan }: { judul: string; subjudul?: string; kanan?: ReactNode }) {
  return (
    // flex-wrap + min-w-48: di HP chip kanan turun ke bawah judul daripada membuat judul terjepit.
    <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div className="min-w-48 flex-1">
        <h2 className="text-lg font-semibold">{judul}</h2>
        {subjudul && <p className="text-xs text-muted-foreground">{subjudul}</p>}
      </div>
      {kanan && <div className="shrink-0">{kanan}</div>}
    </div>
  )
}
