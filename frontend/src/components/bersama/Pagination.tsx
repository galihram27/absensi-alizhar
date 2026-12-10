import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  page: number
  limit: number
  total: number
  /** Satuan di teks "Menampilkan 1–6 dari 148 {satuan}", mis. "siswa", "akun pengguna". */
  satuan: string
  onGantiHalaman: (page: number) => void
  /** Mis. "border-t border-border px-5 py-3" bila diletakkan di kaki kartu tabel. */
  className?: string
}

/**
 * Nomor halaman yang ditampilkan: halaman pertama, terakhir, dan sekitar halaman aktif.
 * Celah diisi "…". Contoh (halaman 5 dari 12): 1 … 4 5 6 … 12
 */
function nomorHalaman(aktif: number, jumlah: number): (number | '…')[] {
  const hasil: (number | '…')[] = []
  for (let n = 1; n <= jumlah; n++) {
    const dekatAktif = Math.abs(n - aktif) <= 1
    if (n === 1 || n === jumlah || dekatAktif) {
      hasil.push(n)
    } else if (hasil[hasil.length - 1] !== '…') {
      hasil.push('…')
    }
  }
  return hasil
}

export function Pagination({ page, limit, total, satuan, onGantiHalaman, className }: Props) {
  const jumlahHalaman = Math.max(1, Math.ceil(total / limit))
  const dari = total === 0 ? 0 : (page - 1) * limit + 1
  const sampai = Math.min(page * limit, total)

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 pt-4 text-[13px]', className)}>
      <p className="text-muted-foreground">
        Menampilkan {dari}–{sampai} dari {total.toLocaleString('id-ID')} {satuan}
      </p>

      {/* Di HP deretan nomor halaman tidak muat, jadi diganti teks "Halaman x dari y". */}
      {jumlahHalaman > 1 && (
        <nav
          aria-label="Navigasi halaman"
          className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start"
        >
          <button
            type="button"
            onClick={() => onGantiHalaman(page - 1)}
            disabled={page <= 1}
            aria-label="Halaman sebelumnya"
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>

          <span className="text-muted-foreground sm:hidden">
            Halaman <span className="font-semibold text-foreground">{page}</span> dari{' '}
            <span className="font-semibold text-foreground">{jumlahHalaman}</span>
          </span>

          <div className="hidden items-center gap-1 sm:flex">
            {nomorHalaman(page, jumlahHalaman).map((n, i) =>
              n === '…' ? (
                <span key={`celah-${i}`} className="px-1 text-muted-foreground">
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => onGantiHalaman(n)}
                  aria-current={n === page ? 'page' : undefined}
                  className={cn(
                    'inline-flex size-8 items-center justify-center rounded-lg tabular-nums',
                    n === page ? 'bg-primary font-semibold text-primary-foreground' : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  {n}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            onClick={() => onGantiHalaman(page + 1)}
            disabled={page >= jumlahHalaman}
            aria-label="Halaman berikutnya"
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  )
}
