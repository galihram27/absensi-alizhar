import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  page: number
  limit: number
  total: number
  /** Satuan di teks "Menampilkan 1–6 dari 148 {satuan}", mis. "siswa", "akun pengguna". */
  satuan: string
  onGantiHalaman: (page: number) => void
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

export function Pagination({ page, limit, total, satuan, onGantiHalaman }: Props) {
  const jumlahHalaman = Math.max(1, Math.ceil(total / limit))
  const dari = total === 0 ? 0 : (page - 1) * limit + 1
  const sampai = Math.min(page * limit, total)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm">
      <p className="text-muted-foreground">
        Menampilkan{' '}
        <span className="font-semibold text-foreground">
          {dari}–{sampai}
        </span>{' '}
        dari <span className="font-semibold text-foreground">{total.toLocaleString('id-ID')}</span> {satuan}
      </p>

      {/* Di HP deretan nomor halaman tidak muat, jadi diganti teks "Halaman x dari y" dan tombol hanya ikon. */}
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
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-muted px-3 font-medium disabled:opacity-50"
          >
            <ChevronLeft className="size-4" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>

          <span className="text-muted-foreground sm:hidden">
            Halaman <span className="font-semibold text-foreground">{page}</span> dari{' '}
            <span className="font-semibold text-foreground">{jumlahHalaman}</span>
          </span>

          <div className="hidden items-center gap-1.5 sm:flex">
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
                    'inline-flex size-9 items-center justify-center rounded-lg font-medium',
                    n === page ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/70',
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
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-muted px-3 font-medium disabled:opacity-50"
          >
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  )
}
