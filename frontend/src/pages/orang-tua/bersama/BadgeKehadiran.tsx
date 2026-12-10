import { StatusKehadiranBadge, type StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'

// Label status di portal Orang Tua (huruf kecil setelah kata pertama, mengikuti desain).
export const LABEL_STATUS_ORANG_TUA: Record<StatusKehadiran, string> = {
  HADIR: 'Hadir',
  HADIR_TERLAMBAT: 'Hadir terlambat',
  IZIN: 'Izin',
  SAKIT: 'Sakit',
  ALFA: 'Alfa',
  MENUNGGU: 'Menunggu',
}

export function BadgeKehadiran({ status, className }: { status: StatusKehadiran; className?: string }) {
  return <StatusKehadiranBadge status={status} label={LABEL_STATUS_ORANG_TUA[status]} className={className} />
}
