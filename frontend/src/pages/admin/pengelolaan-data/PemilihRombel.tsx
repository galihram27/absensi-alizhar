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

/** Kartu tab "Kelas 7/8/9", chip rombel A–I, dan info "Rombel Terpilih". */
export function PemilihRombel({ tingkat, daftarKelas, kelasTerpilih, onGantiTingkat, onGantiRombel }: Props) {
  return (
    <section className="mb-6 flex flex-wrap items-start justify-between gap-5 rounded-xl bg-card p-5 shadow-sm">
      <div className="space-y-4">
        <div role="tablist" aria-label="Pilih tingkat" className="flex flex-wrap gap-2">
          {DAFTAR_TINGKAT.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={t === tingkat}
              onClick={() => onGantiTingkat(t)}
              className={cn(
                'rounded-xl px-5 py-2.5 font-medium transition-colors',
                t === tingkat ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/70',
              )}
            >
              Kelas {t}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm text-muted-foreground">Rombel:</span>
          {daftarKelas === null
            ? [1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="size-10 rounded-full" />)
            : daftarKelas.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => onGantiRombel(k.rombel)}
                  aria-pressed={k.id === kelasTerpilih?.id}
                  aria-label={`Rombel ${k.namaKelas}`}
                  className={cn(
                    'inline-flex size-10 items-center justify-center rounded-full font-medium transition-colors',
                    k.id === kelasTerpilih?.id ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/70',
                  )}
                >
                  {k.rombel}
                </button>
              ))}
        </div>
      </div>

      {kelasTerpilih && <InfoRombel kelas={kelasTerpilih} />}
    </section>
  )
}

function InfoRombel({ kelas }: { kelas: Kelas }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl bg-muted px-4 py-3">
      <div>
        <p className="text-xs text-muted-foreground">Rombel Terpilih</p>
        <p className="font-semibold">
          Kelas {kelas.tingkat}–{kelas.rombel} • {kelas.jumlahSiswaAktif} Siswa
        </p>
      </div>
      <div className="flex items-center gap-2 border-l border-border pl-4">
        <div
          role="progressbar"
          aria-label="Persentase siswa aktif"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={kelas.persenAktif}
          className="h-2 w-16 overflow-hidden rounded-full bg-status-alfa"
        >
          {/* Sisa (merah) = siswa nonaktif, seperti di mockup. */}
          <div className="h-full bg-primary" style={{ width: `${kelas.persenAktif}%` }} />
        </div>
        <span className="text-xs text-muted-foreground">{kelas.persenAktif}% Aktif</span>
      </div>
    </div>
  )
}
