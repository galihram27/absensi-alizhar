import { TabGaris } from '@/components/bersama/TabGaris'
import type { JumlahPerStatus, StatusPengajuan } from '@/services/izinService'

export type FilterStatus = StatusPengajuan | 'SEMUA'

const TAB: { nilai: FilterStatus; label: string }[] = [
  { nilai: 'MENUNGGU', label: 'Menunggu' },
  { nilai: 'DISETUJUI', label: 'Disetujui' },
  { nilai: 'DITOLAK', label: 'Ditolak' },
  { nilai: 'SEMUA', label: 'Semua' },
]

/** Tab "Semua" tidak diberi angka, seperti di desain. */
function jumlahTab(nilai: FilterStatus, perStatus: JumlahPerStatus | null): number | null {
  if (!perStatus || nilai === 'SEMUA') return null
  return perStatus[nilai]
}

/** Tab filter status pengajuan beserta jumlahnya, diletakkan di kepala kartu tabel. */
export function TabStatusIzin({ nilai, perStatus, onUbah }: { nilai: FilterStatus; perStatus: JumlahPerStatus | null; onUbah: (n: FilterStatus) => void }) {
  const item = TAB.map((tab) => ({ ...tab, jumlah: jumlahTab(tab.nilai, perStatus) }))
  return <TabGaris item={item} nilai={nilai} onUbah={onUbah} label="Filter status pengajuan" />
}

export function keStatusApi(filter: FilterStatus): StatusPengajuan | undefined {
  return filter === 'SEMUA' ? undefined : filter
}
