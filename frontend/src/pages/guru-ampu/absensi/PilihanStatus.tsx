import { cn } from '@/lib/utils'
import type { StatusPresensi } from '@/services/guruAmpuService'

// Hadir dibuat lembut (putih, teks hijau) karena paling sering dipilih; Izin/Sakit/Alfa berwarna penuh
// supaya siswa yang tidak hadir langsung terlihat saat guru memindai daftar.
const PILIHAN: { status: StatusPresensi; label: string; kelasTerpilih: string }[] = [
  { status: 'HADIR', label: 'Hadir', kelasTerpilih: 'bg-card text-status-hadir-foreground shadow-xs' },
  { status: 'IZIN', label: 'Izin', kelasTerpilih: 'bg-status-izin text-white' },
  { status: 'SAKIT', label: 'Sakit', kelasTerpilih: 'bg-status-sakit text-white' },
  { status: 'ALFA', label: 'Alfa', kelasTerpilih: 'bg-status-alfa text-white' },
]

type Props = {
  nilai: StatusPresensi | null
  onPilih: (status: StatusPresensi) => void
  namaSiswa: string
  nonaktif: boolean
  className?: string
}

/** Tombol bersegmen Hadir / Izin / Sakit / Alfa untuk satu siswa (radiogroup). */
export function PilihanStatus({ nilai, onPilih, namaSiswa, nonaktif, className }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label={`Status presensi ${namaSiswa}`}
      className={cn('grid grid-cols-4 gap-0.5 rounded-[10px] bg-muted p-[3px]', className)}
    >
      {PILIHAN.map((p) => {
        const terpilih = nilai === p.status
        return (
          <button
            key={p.status}
            type="button"
            role="radio"
            aria-checked={terpilih}
            disabled={nonaktif}
            onClick={() => onPilih(p.status)}
            className={cn(
              'h-8 rounded-lg text-[13px] transition-colors disabled:cursor-not-allowed',
              terpilih ? cn('font-semibold', p.kelasTerpilih) : 'text-muted-foreground hover:text-foreground disabled:opacity-60',
            )}
          >
            {p.label}
          </button>
        )
      })}
    </div>
  )
}
