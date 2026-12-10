import { History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { BadgePembinaan } from '../bersama/BadgePembinaan'
import { ChipTindakLanjut } from '../bersama/ChipPiket'

type Props = {
  /** null = masih memuat. */
  data: ItemKeterlambatan[] | null
  sekarang: Date
  onDetail: (item: ItemKeterlambatan) => void
}

const formatTanggalSingkat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' })

/** "2026-12-09" + "07:22" → "9 Des · 07:22" */
function tanggalDanJam(item: ItemKeterlambatan): string {
  const tanggal = formatTanggalSingkat.format(new Date(`${item.tanggal}T00:00:00+07:00`)).replace('.', '')
  return `${tanggal} · ${item.jamDatang}`
}

/** Tabel riwayat keterlambatan; di HP menjadi daftar. Diletakkan di kartu tanpa padding. */
export function TabelRiwayatPiket({ data, sekarang, onDetail }: Props) {
  if (data === null) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-12 text-center text-sm text-muted-foreground">
        <History className="size-10 opacity-60" />
        Belum ada catatan keterlambatan untuk filter ini.
      </div>
    )
  }

  return (
    <>
      <ul className="divide-y divide-border md:hidden">
        {data.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
            <div className="min-w-0 space-y-1">
              <p className="font-semibold">
                {item.nama} <span className="font-normal text-muted-foreground">· {item.kelas}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {tanggalDanJam(item)} · {item.akumulasiBulanIni}× bulan ini
              </p>
              <div className="flex flex-wrap gap-1.5">
                <BadgePembinaan item={item} sekarang={sekarang} />
                <ChipTindakLanjut tindakLanjut={item.tindakLanjut} />
              </div>
            </div>
            <Button variant="outline" size="sm" className="h-8 shrink-0 rounded-lg bg-card" onClick={() => onDetail(item)}>
              Detail
            </Button>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
              <th className="px-5 py-2.5 font-semibold">Siswa</th>
              <th className="px-4 py-2.5 font-semibold">Kelas</th>
              <th className="px-4 py-2.5 font-semibold">Tanggal &amp; jam tiba</th>
              <th className="px-4 py-2.5 font-semibold">Pembinaan</th>
              <th className="px-4 py-2.5 font-semibold">Bulan ini</th>
              <th className="px-4 py-2.5 font-semibold">Tindak lanjut</th>
              <th className="px-5 py-2.5">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((item) => (
              <tr key={item.id}>
                <td className="px-5 py-3">
                  <p className="font-semibold">{item.nama}</p>
                  <p className="text-xs text-muted-foreground">NIS {item.nis}</p>
                </td>
                <td className="px-4 py-3">{item.kelas}</td>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">{tanggalDanJam(item)}</td>
                <td className="px-4 py-3">
                  <BadgePembinaan item={item} sekarang={sekarang} />
                </td>
                <td className="px-4 py-3">{item.akumulasiBulanIni}×</td>
                <td className="px-4 py-3">
                  {item.tindakLanjut ? <ChipTindakLanjut tindakLanjut={item.tindakLanjut} /> : <span className="text-muted-foreground">–</span>}
                </td>
                <td className="px-5 py-3 text-right">
                  <Button variant="outline" size="sm" className="h-8 rounded-lg bg-card" onClick={() => onDetail(item)}>
                    Detail
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
