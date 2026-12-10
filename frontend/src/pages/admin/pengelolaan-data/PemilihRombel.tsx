import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Kelas } from '@/services/dataSekolahService'

const DAFTAR_TINGKAT = [7, 8, 9]

type Props = {
  tingkat: number
  daftarKelas: Kelas[] | null
  kelasTerpilih: Kelas | null
  onGantiTingkat: (tingkat: number) => void
  onGantiRombel: (rombel: string) => void
}

// Tombol di dalam grup abu: yang terpilih menjadi "kartu" putih kecil.
const KELAS_GRUP = 'inline-flex shrink-0 items-center gap-0.5 rounded-[10px] bg-muted p-1'
function kelasTombol(terpilih: boolean) {
  return cn(
    'h-8 shrink-0 rounded-lg px-3 text-[13px] transition-colors',
    terpilih ? 'bg-card font-semibold text-foreground shadow-xs' : 'font-medium text-muted-foreground hover:text-foreground',
  )
}

/** Dua grup tombol: tingkat (Kelas 7/8/9) lalu rombel (7A, 7B, …). */
export function PemilihRombel({ tingkat, daftarKelas, kelasTerpilih, onGantiTingkat, onGantiRombel }: Props) {
  return (
    // overflow-x-auto: di HP deretan rombel bisa digeser bila tidak muat.
    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
      <div role="tablist" aria-label="Pilih tingkat" className={KELAS_GRUP}>
        {DAFTAR_TINGKAT.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tingkat} onClick={() => onGantiTingkat(t)} className={kelasTombol(t === tingkat)}>
            Kelas {t}
          </button>
        ))}
      </div>

      <div className="max-w-full overflow-x-auto">
        <div aria-label="Pilih rombel" className={KELAS_GRUP}>
          {daftarKelas === null
            ? [1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-8 w-9 rounded-lg" />)
            : daftarKelas.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => onGantiRombel(k.rombel)}
                  aria-pressed={k.id === kelasTerpilih?.id}
                  className={kelasTombol(k.id === kelasTerpilih?.id)}
                >
                  {k.namaKelas}
                </button>
              ))}
        </div>
      </div>
    </div>
  )
}
