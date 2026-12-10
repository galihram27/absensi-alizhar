import { Loader2 } from 'lucide-react'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { formatMenitDetik, persenBerjalan, sisaMs, statusDiLayar } from '../bersama/pembinaan'

type Props = {
  /** null = masih memuat. */
  daftar: ItemKeterlambatan[] | null
  sekarang: Date
  bolehMenyelesaikan: boolean
  idSedangDiselesaikan: number | null
  onSelesai: (item: ItemKeterlambatan) => void
}

/** Siswa yang pembinaannya masih berjalan, dengan hitung mundur & progres. Yang sudah selesai ada di Dashboard/Riwayat. */
export function KartuSedangPembinaan({ daftar, sekarang, bolehMenyelesaikan, idSedangDiselesaikan, onSelesai }: Props) {
  // Dihitung ulang dari jam server agar siswa langsung hilang dari daftar saat hitung mundurnya habis.
  const sedangBerjalan = (daftar ?? []).filter((d) => statusDiLayar(d, sekarang) === 'SEDANG')

  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul="Sedang pembinaan" kanan={daftar && <span className="text-xs text-muted-foreground">{sedangBerjalan.length} siswa</span>} />

      {daftar === null && (
        <div className="space-y-3 p-5">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      )}
      {daftar !== null && sedangBerjalan.length === 0 && (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">Tidak ada siswa yang sedang pembinaan.</p>
      )}

      <ul className="divide-y divide-border">
        {sedangBerjalan.map((item) => (
          <li key={item.id} className="flex items-center gap-4 px-5 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {item.nama} <span className="font-normal text-muted-foreground">· {item.kelas}</span>
              </p>
              <p className="text-xs text-muted-foreground">Tiba {item.jamDatang}</p>
              <div className="mt-1.5 h-1.5 max-w-72 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-status-izin" style={{ width: `${persenBerjalan(item, sekarang)}%` }} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg leading-tight font-bold tabular-nums">{formatMenitDetik(sisaMs(item, sekarang))}</p>
              <p className="text-xs text-muted-foreground">tersisa</p>
            </div>
            {bolehMenyelesaikan && (
              <Button
                variant="outline"
                size="sm"
                className="hidden h-8 rounded-lg bg-card sm:inline-flex"
                disabled={idSedangDiselesaikan === item.id}
                onClick={() => onSelesai(item)}
              >
                {idSedangDiselesaikan === item.id && <Loader2 className="size-3.5 animate-spin" />}
                Selesaikan
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Kartu>
  )
}
