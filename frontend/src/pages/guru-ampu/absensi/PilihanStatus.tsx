import { cn } from '@/lib/utils'
import type { StatusPresensi } from '@/services/guruAmpuService'

const PILIHAN: { status: StatusPresensi; label: string; kelasTerpilih: string }[] = [
  { status: 'HADIR', label: 'Hadir', kelasTerpilih: 'border-primary bg-primary text-primary-foreground' },
  { status: 'IZIN', label: 'Izin', kelasTerpilih: 'border-status-izin bg-status-izin/20 text-status-izin-foreground' },
  { status: 'SAKIT', label: 'Sakit', kelasTerpilih: 'border-status-sakit bg-status-sakit/20 text-status-sakit-foreground' },
  { status: 'ALFA', label: 'Alfa', kelasTerpilih: 'border-status-alfa bg-status-alfa/15 text-status-alfa-foreground' },
]

type Props = {
  nilai: StatusPresensi | null
  onPilih: (status: StatusPresensi) => void
  namaSiswa: string
  nonaktif: boolean
}

/** Empat tombol Hadir / Izin / Sakit / Alfa untuk satu siswa (radiogroup). Di HP keempatnya dibagi rata selebar kartu. */
export function PilihanStatus({ nilai, onPilih, namaSiswa, nonaktif }: Props) {
  return (
    <div role="radiogroup" aria-label={`Status presensi ${namaSiswa}`} className="grid grid-cols-4 gap-1.5 md:flex md:gap-2">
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
              'h-9 w-full rounded-md md:w-20 border bg-card text-sm font-medium transition-colors disabled:cursor-not-allowed',
              terpilih ? p.kelasTerpilih : 'hover:bg-muted disabled:opacity-60',
            )}
          >
            {p.label}
          </button>
        )
      })}
    </div>
  )
}
