import { CalendarDays } from 'lucide-react'
import { formatTanggalPanjang } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Chip "Senin, 16 November 2026" (hari ini, Asia/Jakarta). */
export function ChipTanggal({ className, polos = false }: { className?: string; polos?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap',
        polos ? 'text-foreground' : 'bg-card shadow-sm',
        className,
      )}
    >
      <CalendarDays className={cn('size-4', polos ? 'text-muted-foreground' : 'text-primary')} />
      {formatTanggalPanjang()}
    </span>
  )
}
