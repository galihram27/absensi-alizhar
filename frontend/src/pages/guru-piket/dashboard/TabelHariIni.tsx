import { useState } from 'react'
import { Link } from 'react-router'
import { Loader2, Search } from 'lucide-react'
import { Kartu, KepalaKartu } from '@/components/bersama/Kartu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { BadgePembinaan } from '../bersama/BadgePembinaan'
import { ChipTindakLanjut } from '../bersama/ChipPiket'
import { statusDiLayar } from '../bersama/pembinaan'

const JUMLAH_DITAMPILKAN = 5

type PropsAksi = {
  sekarang: Date
  bolehMenyelesaikan: boolean
  idSedangDiselesaikan: number | null
  onSelesai: (item: ItemKeterlambatan) => void
}

type Props = PropsAksi & {
  /** null = masih memuat. */
  daftar: ItemKeterlambatan[] | null
}

/** "Keterlambatan hari ini": pencarian dilakukan di browser karena datanya hanya hari ini. */
export function TabelHariIni({ daftar, ...propsAksi }: Props) {
  const { sekarang } = propsAksi
  const [cari, setCari] = useState('')
  const kataKunci = cari.trim().toLowerCase()
  const tersaring = (daftar ?? []).filter((d) => !kataKunci || d.nama.toLowerCase().includes(kataKunci) || d.kelas.toLowerCase().includes(kataKunci))
  const ditampilkan = tersaring.slice(0, JUMLAH_DITAMPILKAN)

  const kolomCari = (
    <div className="relative w-44 sm:w-60">
      <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari siswa" aria-label="Cari siswa" className="h-9 rounded-[10px] bg-card pl-9" />
    </div>
  )

  return (
    <Kartu tanpaPadding className="overflow-hidden">
      <KepalaKartu judul="Keterlambatan hari ini" kanan={kolomCari} />

      {daftar === null && (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      )}
      {daftar !== null && ditampilkan.length === 0 && (
        <p className="px-5 py-12 text-center text-sm text-muted-foreground">
          {daftar.length === 0 ? 'Belum ada siswa terlambat hari ini.' : 'Tidak ada siswa yang cocok dengan pencarian.'}
        </p>
      )}

      {ditampilkan.length > 0 && (
        <>
          <ul className="divide-y divide-border md:hidden">
            {ditampilkan.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold">
                    {item.nama} <span className="font-normal text-muted-foreground">· {item.kelas}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tiba {item.jamDatang} · {item.akumulasiBulanIni}× bulan ini
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <BadgePembinaan item={item} sekarang={sekarang} />
                    <ChipTindakLanjut tindakLanjut={item.tindakLanjut} />
                  </div>
                </div>
                <TombolSelesai item={item} {...propsAksi} />
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Siswa</th>
                  <th className="px-4 py-2.5 font-semibold">Kelas</th>
                  <th className="px-4 py-2.5 font-semibold">Tiba</th>
                  <th className="px-4 py-2.5 font-semibold">Pembinaan</th>
                  <th className="px-4 py-2.5 font-semibold">Bulan ini</th>
                  <th className="px-5 py-2.5">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ditampilkan.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3 font-semibold">{item.nama}</td>
                    <td className="px-4 py-3">{item.kelas}</td>
                    <td className="px-4 py-3 tabular-nums">{item.jamDatang}</td>
                    <td className="px-4 py-3">
                      <BadgePembinaan item={item} sekarang={sekarang} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5">
                        {item.akumulasiBulanIni}×
                        <ChipTindakLanjut tindakLanjut={item.tindakLanjut} />
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <TombolSelesai item={item} {...propsAksi} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {daftar !== null && daftar.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-3 text-sm">
          <span className="text-muted-foreground">
            {ditampilkan.length} dari {tersaring.length} siswa
          </span>
          <Link to="/piket/riwayat" className="font-semibold text-primary hover:underline">
            Lihat riwayat
          </Link>
        </div>
      )}
    </Kartu>
  )
}

/** Tombol "Selesaikan" hanya untuk pembinaan yang masih berjalan, dan hanya di hari piket. */
function TombolSelesai({ item, sekarang, bolehMenyelesaikan, idSedangDiselesaikan, onSelesai }: PropsAksi & { item: ItemKeterlambatan }) {
  if (!bolehMenyelesaikan || statusDiLayar(item, sekarang) !== 'SEDANG') return null
  const sedangDiselesaikan = idSedangDiselesaikan === item.id
  return (
    <Button variant="outline" size="sm" className="h-8 shrink-0 rounded-lg bg-card" disabled={sedangDiselesaikan} onClick={() => onSelesai(item)}>
      {sedangDiselesaikan && <Loader2 className="size-3.5 animate-spin" />}
      Selesaikan
    </Button>
  )
}
