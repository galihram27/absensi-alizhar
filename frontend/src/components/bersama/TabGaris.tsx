import { cn } from '@/lib/utils'

export type ItemTab<T extends string> = { nilai: T; label: string; /** null/undefined = jumlah tidak ditampilkan. */ jumlah?: number | null }

type Props<T extends string> = {
  item: ItemTab<T>[]
  nilai: T
  onUbah: (nilai: T) => void
  label: string
  className?: string
}

/**
 * Tab bergaris bawah di kepala kartu (mis. "Menunggu 4 · Disetujui 12 · …").
 * Tab aktif berwarna hijau dengan garis tebal di bawahnya.
 */
export function TabGaris<T extends string>({ item, nilai, onUbah, label, className }: Props<T>) {
  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-6 overflow-x-auto border-b border-border px-5', className)}>
      {item.map((tab) => {
        const aktif = tab.nilai === nilai
        return (
          <button
            key={tab.nilai}
            type="button"
            role="tab"
            aria-selected={aktif}
            onClick={() => onUbah(tab.nilai)}
            className={cn(
              'relative inline-flex shrink-0 items-center gap-2 py-3.5 text-sm outline-none focus-visible:text-primary',
              aktif ? 'font-semibold text-primary' : 'font-medium text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
            {tab.jumlah !== undefined && tab.jumlah !== null && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums',
                  aktif ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                )}
              >
                {tab.jumlah}
              </span>
            )}
            {aktif && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" aria-hidden="true" />}
          </button>
        )
      })}
    </div>
  )
}
