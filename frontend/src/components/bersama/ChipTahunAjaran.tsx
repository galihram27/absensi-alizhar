import { useEffect, useState } from 'react'
import { CalendarDays, GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { tahunAjaranAktif, type TahunAjaranAktif } from '@/services/umumService'

// Tahun ajaran jarang berubah: cukup diambil sekali per sesi halaman.
let cache: Promise<TahunAjaranAktif | null> | null = null

export function useTahunAjaran() {
  const [data, setData] = useState<TahunAjaranAktif | null>(null)
  useEffect(() => {
    cache ??= tahunAjaranAktif().catch(() => {
      cache = null
      return null
    })
    let aktif = true
    void cache.then((ta) => aktif && setData(ta))
    return () => {
      aktif = false
    }
  }, [])
  return data
}

type Varian = 'hijau' | 'abu'

/** Chip "T.A. 2026/2027 • Semester …" di header semua portal. */
export function ChipTahunAjaran({ varian = 'hijau', ikon, className }: { varian?: Varian; ikon?: 'topi' | 'kalender'; className?: string }) {
  const ta = useTahunAjaran()
  if (!ta) return null
  const Ikon = ikon === 'topi' ? GraduationCap : ikon === 'kalender' ? CalendarDays : null
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-medium whitespace-nowrap',
        varian === 'hijau'
          ? 'bg-badge-aktif text-badge-aktif-foreground'
          : 'border border-border bg-muted text-foreground',
        className,
      )}
    >
      {Ikon && <Ikon className="size-3.5" />}
      {ta.label}
    </span>
  )
}
