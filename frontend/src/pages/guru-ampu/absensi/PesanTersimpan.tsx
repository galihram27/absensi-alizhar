import { CircleCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { AbsensiSesi, StatusPresensi } from '@/services/guruAmpuService'

const DURASI_MS = 6000

const RINCIAN: { status: StatusPresensi; label: string; warna: string }[] = [
  { status: 'HADIR', label: 'Hadir', warna: 'bg-status-hadir/10 text-status-hadir-foreground' },
  { status: 'IZIN', label: 'Izin', warna: 'bg-status-izin/10 text-status-izin-foreground' },
  { status: 'SAKIT', label: 'Sakit', warna: 'bg-status-sakit/10 text-status-sakit-foreground' },
  { status: 'ALFA', label: 'Alfa', warna: 'bg-status-alfa/10 text-status-alfa-foreground' },
]

type Props = {
  id: string | number
  sesi: AbsensiSesi['sesi']
  rekap: Record<StatusPresensi, number>
}

/** Kartu putih dengan ikon centang, rekap per status, dan garis waktu yang menyusut sampai pesan hilang. */
function KartuPesan({ id, sesi, rekap }: Props) {
  return (
    <div className="relative w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
      <div className="flex gap-3.5 p-4 pr-10">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-status-hadir/10 text-status-hadir">
          <CircleCheck className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">Absensi kelas {sesi.kelas.nama} tersimpan</p>
          <p className="truncate text-xs text-muted-foreground">{sesi.mapel.nama}</p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {RINCIAN.map((r) => (
              <li key={r.status} className={cn('rounded-full px-2 py-0.5 text-xs font-medium tabular-nums', r.warna)}>
                {r.label} {rekap[r.status]}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button
        type="button"
        onClick={() => toast.dismiss(id)}
        aria-label="Tutup pesan"
        className="absolute top-3 right-3 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <div className="h-1 origin-left animate-[menyusut_6s_linear_forwards] bg-status-hadir" />
    </div>
  )
}

/**
 * Pesan sukses dibuat menonjol (tengah atas, tampil lebih lama, berisi rekap) karena toast kecil
 * di pojok kanan mudah terlewat setelah guru menekan Simpan.
 * TODO(desain): tampilan pesan sukses absensi tidak ada di mockup.
 */
export function tampilkanPesanTersimpan(sesi: AbsensiSesi['sesi'], rekap: Record<StatusPresensi, number>) {
  toast.custom((id) => <KartuPesan id={id} sesi={sesi} rekap={rekap} />, {
    position: 'top-center',
    duration: DURASI_MS,
  })
}
