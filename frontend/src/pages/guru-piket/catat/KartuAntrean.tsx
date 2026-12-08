import { ClipboardList } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import type { AntreanHariIni, ItemKeterlambatan } from '@/services/guruPiketService'
import { AksiPembinaan } from '../bersama/AksiPembinaan'
import { ChipKelas, ChipTelat, ChipTindakLanjut } from '../bersama/ChipPiket'
import { statusDiLayar } from '../bersama/pembinaan'

type Props = {
  /** null = masih memuat. */
  antrean: AntreanHariIni | null
  sekarang: Date
  idSedangDiselesaikan: number | null
  onSelesai: (item: ItemKeterlambatan) => void
}

/** "Antrean Pencatatan & Pembinaan Hari Ini". */
export function KartuAntrean({ antrean, sekarang, idSedangDiselesaikan, onSelesai }: Props) {
  // Ringkasan dihitung ulang dari jam server agar ikut berubah saat hitung mundur habis.
  const berjalan = antrean?.daftar.filter((d) => statusDiLayar(d, sekarang) === 'SEDANG').length ?? 0
  const selesai = (antrean?.daftar.length ?? 0) - berjalan

  return (
    <section className="flex flex-col rounded-xl bg-card p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-lg font-semibold">Antrean Pencatatan &amp; Pembinaan Hari Ini</h2>
          <p className="text-xs text-muted-foreground">Timer berjalan real-time &amp; otomatis selesai saat mencapai 00:00</p>
        </div>
        <div className="flex shrink-0 gap-2 text-xs font-medium">
          <span className="rounded-lg bg-badge-admin px-3 py-1.5 text-badge-admin-foreground">{berjalan} Berjalan</span>
          <span className="rounded-lg bg-badge-aktif px-3 py-1.5 text-badge-aktif-foreground">{selesai} Selesai</span>
        </div>
      </div>

      <div className="flex-1 space-y-3">
        {antrean === null && [1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        {antrean?.daftar.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
            <ClipboardList className="size-10 opacity-60" />
            Belum ada siswa terlambat yang dicatat hari ini.
          </div>
        )}
        {antrean?.daftar.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border bg-muted p-4">
            <div className="min-w-0 space-y-1.5">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{item.nama}</span>
                <ChipKelas kelas={item.kelas} />
                <span className="text-sm text-destructive">• Tiba: {item.jamDatang} WIB</span>
              </p>
              <p className="flex flex-wrap gap-2">
                <ChipTelat jumlah={item.akumulasiBulanIni} tindakLanjut={item.tindakLanjut} />
                <ChipTindakLanjut tindakLanjut={item.tindakLanjut} />
              </p>
            </div>
            <AksiPembinaan
              item={item}
              sekarang={sekarang}
              onSelesai={antrean.pencatatan.boleh ? onSelesai : null}
              sedangMenyelesaikan={idSedangDiselesaikan === item.id}
            />
          </div>
        ))}
      </div>

      {antrean && (
        <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">Total tercatat hari ini: {antrean.daftar.length} siswa</p>
      )}
    </section>
  )
}
