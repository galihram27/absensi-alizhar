import { cn } from '@/lib/utils'
import type { StatusPresensi } from '@/services/guruAmpuService'

// Tombol terpilih: garis dan teks berwarna status, latar warna status yang sangat muda.
const PILIHAN: { status: StatusPresensi; label: string; kelasTerpilih: string }[] = [
  { status: 'HADIR', label: 'Hadir', kelasTerpilih: 'border-status-hadir bg-status-hadir/10 text-status-hadir-foreground font-semibold' },
  { status: 'IZIN', label: 'Izin', kelasTerpilih: 'border-status-izin bg-status-izin/10 text-status-izin-foreground font-semibold' },
  { status: 'SAKIT', label: 'Sakit', kelasTerpilih: 'border-status-sakit bg-status-sakit/10 text-status-sakit-foreground font-semibold' },
  { status: 'ALFA', label: 'Alfa', kelasTerpilih: 'border-status-alfa bg-status-alfa/10 text-status-alfa-foreground font-semibold' },
]

type Props = {
  nilai: StatusPresensi | null
  onPilih: (status: StatusPresensi) => void
  namaSiswa: string
  nonaktif: boolean
}

/** Empat tombol Hadir / Izin / Sakit / Alfa untuk satu siswa (radiogroup). Di HP keempatnya dibagi rata selebar baris. */
export function PilihanStatus({ nilai, onPilih, namaSiswa, nonaktif }: Props) {
  return (
    <div role="radiogroup" aria-label={`Status presensi ${namaSiswa}`} className="grid grid-cols-4 gap-2 md:flex">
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
              'h-9 w-full rounded-lg border bg-card text-sm transition-colors disabled:cursor-not-allowed md:h-8 md:w-[70px]',
              terpilih ? p.kelasTerpilih : 'border-input hover:bg-muted disabled:opacity-60',
            )}
          >
            {p.label}
          </button>
        )
      })}
    </div>
  )
}
