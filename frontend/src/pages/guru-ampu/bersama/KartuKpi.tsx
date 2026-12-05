import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type Props = {
  judul: string
  ikon: LucideIcon
  /** Kelas garis atas, mis. "border-accent-green". */
  aksen: string
  /** Kelas warna lingkaran ikon. */
  warnaIkon: string
  /** false = tampilkan skeleton. */
  siap: boolean
  children: ReactNode
}

/** Kartu KPI portal Guru Ampu: garis atas berwarna, judul kecil, ikon dalam lingkaran di kanan. */
export function KartuKpi({ judul, ikon: Ikon, aksen, warnaIkon, siap, children }: Props) {
  return (
    <section className={cn('rounded-xl border-t-8 bg-card p-5 shadow-sm', aksen)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">{judul}</p>
        <span className={cn('inline-flex size-9 shrink-0 items-center justify-center rounded-full', warnaIkon)}>
          <Ikon className="size-4" />
        </span>
      </div>
      <div className="mt-2">{siap ? children : <Skeleton className="h-16 w-40" />}</div>
    </section>
  )
}
