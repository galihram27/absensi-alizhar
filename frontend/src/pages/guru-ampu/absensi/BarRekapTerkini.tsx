import { CheckCheck, CircleCheck, CircleX, Info, Thermometer } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { StatusPresensi } from '@/services/guruAmpuService'

type Props = {
  jumlah: Record<StatusPresensi, number>
  total: number
  terkunci: boolean
  onTandaiSemuaHadir: () => void
}

/** Baris "Rekap Terkini" (dihitung dari pilihan di layar) + tombol "Tandai Semua Hadir". */
export function BarRekapTerkini({ jumlah, total, terkunci, onTandaiSemuaHadir }: Props) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-1 text-muted-foreground">Rekap Terkini:</span>
        <ChipRekap label="Total" nilai={total} warna="bg-card text-foreground" />
        <ChipRekap label="Hadir" nilai={jumlah.HADIR} ikon={CircleCheck} warna="bg-status-hadir/15 text-status-hadir-foreground" />
        <ChipRekap label="Izin" nilai={jumlah.IZIN} ikon={Info} warna="bg-status-izin/20 text-status-izin-foreground" />
        <ChipRekap label="Sakit" nilai={jumlah.SAKIT} ikon={Thermometer} warna="bg-status-sakit/20 text-status-sakit-foreground" />
        <ChipRekap label="Alfa" nilai={jumlah.ALFA} ikon={CircleX} warna="bg-status-alfa/15 text-status-alfa-foreground" />
      </div>
      {!terkunci && (
        <Button variant="outline" className="h-10 bg-card" onClick={onTandaiSemuaHadir}>
          <CheckCheck className="size-4 text-primary" />
          Tandai Semua Hadir
        </Button>
      )}
    </div>
  )
}

function ChipRekap({ label, nilai, ikon: Ikon, warna }: { label: string; nilai: number; ikon?: LucideIcon; warna: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium', warna)}>
      {Ikon && <Ikon className="size-3.5" />}
      {label}: <span className="font-semibold tabular-nums">{nilai}</span>
    </span>
  )
}
