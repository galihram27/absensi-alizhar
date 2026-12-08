import { Link } from 'react-router'
import { BookOpen, ChevronRight, Info, Loader2 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { formatMenitDetik, persenBerjalan, sisaMs, statusDiLayar } from '../bersama/pembinaan'

type Props = {
  daftar: ItemKeterlambatan[] | null
  sekarang: Date
  durasiMenit: number
  bolehMenyelesaikan: boolean
  idSedangDiselesaikan: number | null
  onSelesai: (item: ItemKeterlambatan) => void
}

/** "Pembinaan Perpus": siswa yang masih membaca di perpustakaan, dengan hitung mundur & progress. */
export function KartuPembinaanPerpus({ daftar, sekarang, durasiMenit, bolehMenyelesaikan, idSedangDiselesaikan, onSelesai }: Props) {
  const sedangBerjalan = (daftar ?? []).filter((d) => statusDiLayar(d, sekarang) === 'SEDANG')

  return (
    <section className="flex h-fit flex-col rounded-xl bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-badge-admin text-badge-admin-foreground">
            <BookOpen className="size-4" />
          </span>
          Pembinaan Perpus ({durasiMenit} Mnt)
        </h2>
        <span className="rounded-md bg-badge-admin px-2 py-0.5 text-xs font-medium text-badge-admin-foreground">Otomatis</span>
      </div>

      <p className="mb-4 flex gap-2 rounded-xl border border-accent-yellow/50 bg-badge-peringatan p-3 text-xs text-badge-peringatan-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        <span>
          <strong>Aturan Pembinaan:</strong> Siswa terlambat membaca buku di perpustakaan selama {durasiMenit} menit. Status otomatis berubah
          menjadi Selesai saat timer habis.
        </span>
      </p>

      <div className="max-h-[26rem] space-y-3 overflow-y-auto">
        {daftar === null && <Skeleton className="h-24 rounded-xl" />}
        {daftar !== null && sedangBerjalan.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">Tidak ada siswa yang sedang pembinaan.</p>
        )}
        {sedangBerjalan.map((item) => (
          <div key={item.id} className="rounded-xl border p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold">{item.nama}</p>
                <p className="text-xs text-muted-foreground">
                  Kelas {item.kelas} • Tiba {item.jamDatang} WIB
                </p>
              </div>
              <span className="text-xl font-bold text-accent-purple tabular-nums">{formatMenitDetik(sisaMs(item, sekarang))}</span>
            </div>
            <div className="my-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-accent-purple" style={{ width: `${persenBerjalan(item, sekarang)}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-accent-purple">Baca Buku Perpus</span>
              {bolehMenyelesaikan && (
                <button
                  type="button"
                  onClick={() => onSelesai(item)}
                  disabled={idSedangDiselesaikan === item.id}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                >
                  {idSedangDiselesaikan === item.id && <Loader2 className="size-3 animate-spin" />}
                  Selesaikan
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Link to="/piket/riwayat" className="mt-4 inline-flex items-center justify-center gap-1 rounded-lg bg-muted py-2.5 text-sm font-medium hover:bg-surface">
        Riwayat Pembinaan <ChevronRight className="size-4" />
      </Link>
    </section>
  )
}
