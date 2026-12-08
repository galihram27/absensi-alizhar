import { StatusKehadiranBadge, type StatusKehadiran } from '@/components/bersama/StatusKehadiranBadge'

// Portal Orang Tua memakai istilah mockup "Tidak Hadir" untuk Alfa.
export const LABEL_STATUS_ORANG_TUA: Record<StatusKehadiran, string> = {
  HADIR: 'Hadir',
  HADIR_TERLAMBAT: 'Hadir Terlambat',
  IZIN: 'Izin',
  SAKIT: 'Sakit',
  ALFA: 'Tidak Hadir',
  MENUNGGU: 'Menunggu',
}

export function BadgeKehadiran({ status, className }: { status: StatusKehadiran; className?: string }) {
  return <StatusKehadiranBadge status={status} label={LABEL_STATUS_ORANG_TUA[status]} className={className} />
}
