import { Check, History } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { formatTanggalPendek, inisial } from '@/lib/format'
import type { ItemKeterlambatan } from '@/services/guruPiketService'
import { ChipKelas, ChipTelat, ChipTindakLanjut } from '../bersama/ChipPiket'
import { formatMenitDetik, persenBerjalan, sisaMs, statusDiLayar } from '../bersama/pembinaan'

type Props = {
  data: ItemKeterlambatan[] | null
  sekarang: Date
  durasiMenit: number
  onDetail: (item: ItemKeterlambatan) => void
}

export function TabelRiwayatPiket({ data, sekarang, durasiMenit, onDetail }: Props) {
  if (data === null) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    )
  }
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
        <History className="size-10 opacity-60" />
        Belum ada catatan keterlambatan untuk filter ini.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[60rem] text-sm">
        <thead>
          <tr className="border-b text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <th className="px-3 py-3">Siswa &amp; Kelas</th>
            <th className="px-3 py-3">Tanggal &amp; Jam Tiba</th>
            <th className="px-3 py-3">Akumulasi</th>
            <th className="px-3 py-3">Pembinaan (Perpus {durasiMenit} Mnt)</th>
            <th className="px-3 py-3">Status &amp; Tindak Lanjut</th>
            <th className="px-3 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => {
            const sedang = statusDiLayar(item, sekarang) === 'SEDANG'
            return (
              <tr key={item.id} className="border-b last:border-0">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">{inisial(item.nama)}</span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-semibold">
                        <span className="truncate">{item.nama}</span>
                        <ChipKelas kelas={item.kelas} />
                      </p>
                      <p className="text-xs text-muted-foreground">NIS: {item.nis}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 whitespace-nowrap">
                  {formatTanggalPendek(`${item.tanggal}T00:00:00+07:00`)} • {item.jamDatang} WIB
                </td>
                <td className="px-3 py-3">
                  <ChipTelat jumlah={item.akumulasiBulanIni} tindakLanjut={item.tindakLanjut} />
                </td>
                <td className="px-3 py-3">{sedang ? <ProgresBerjalan item={item} sekarang={sekarang} /> : <ChipTuntas item={item} />}</td>
                <td className="px-3 py-3">
                  <div className="flex flex-col items-start gap-1">
                    {sedang ? (
                      <span className="rounded bg-badge-peringatan px-2 py-0.5 text-xs font-medium text-badge-peringatan-foreground">• Sedang Pembinaan</span>
                    ) : (
                      <span className="rounded bg-badge-aktif px-2 py-0.5 text-xs font-medium text-badge-aktif-foreground">Pembinaan Selesai</span>
                    )}
                    <ChipTindakLanjut tindakLanjut={item.tindakLanjut} />
                  </div>
                </td>
                <td className="px-3 py-3 text-right">
                  <button type="button" onClick={() => onDetail(item)} className="rounded-lg border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted">
                    Detail
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ProgresBerjalan({ item, sekarang }: { item: ItemKeterlambatan; sekarang: Date }) {
  return (
    <div className="w-44">
      <p className="font-semibold text-status-terlambat-foreground tabular-nums">{formatMenitDetik(sisaMs(item, sekarang))}</p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-badge-peringatan">
        <div className="h-full rounded-full bg-status-terlambat" style={{ width: `${persenBerjalan(item, sekarang)}%` }} />
      </div>
    </div>
  )
}

function ChipTuntas({ item }: { item: ItemKeterlambatan }) {
  const label = item.statusPembinaan === 'SELESAI_MANUAL' ? 'Disubmit piket' : 'Tuntas (otomatis)'
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-badge-guru px-2.5 py-1 text-xs font-medium text-badge-guru-foreground">
      <Check className="size-3.5" />
      {label}
    </span>
  )
}
