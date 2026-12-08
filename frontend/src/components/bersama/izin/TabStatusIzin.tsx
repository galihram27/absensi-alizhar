import { cn } from '@/lib/utils'
import type { JumlahPerStatus, StatusPengajuan } from '@/services/izinService'

export type FilterStatus = StatusPengajuan | 'SEMUA'

const TAB: { nilai: FilterStatus; label: string }[] = [
  { nilai: 'MENUNGGU', label: 'Menunggu' },
  { nilai: 'DISETUJUI', label: 'Disetujui' },
  { nilai: 'DITOLAK', label: 'Ditolak' },
  { nilai: 'SEMUA', label: 'Semua' },
]

function jumlahTab(nilai: FilterStatus, perStatus: JumlahPerStatus | null): number | null {
  if (!perStatus) return null
  if (nilai === 'SEMUA') return perStatus.MENUNGGU + perStatus.DISETUJUI + perStatus.DITOLAK
  return perStatus[nilai]
}

/** Tab filter status pengajuan beserta jumlahnya. */
export function TabStatusIzin({ nilai, perStatus, onUbah }: { nilai: FilterStatus; perStatus: JumlahPerStatus | null; onUbah: (n: FilterStatus) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter status pengajuan">
      {TAB.map((tab) => {
        const aktif = tab.nilai === nilai
        const jumlah = jumlahTab(tab.nilai, perStatus)
        return (
          <button
            key={tab.nilai}
            type="button"
            role="tab"
            aria-selected={aktif}
            onClick={() => onUbah(tab.nilai)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
              aktif ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/70',
            )}
          >
            {tab.label}
            {jumlah !== null && (
              <span className={cn('rounded-full px-2 py-0.5 text-xs', aktif ? 'bg-primary-foreground/20' : 'bg-card')}>{jumlah}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function keStatusApi(filter: FilterStatus): StatusPengajuan | undefined {
  return filter === 'SEMUA' ? undefined : filter
}
